import {
  AfterViewInit,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import * as L from 'leaflet';
import * as GeoJSON from 'geojson';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-manu',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './manu.component.html',
  styleUrl: './manu.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})


export class ManuComponent implements AfterViewInit, OnChanges {

  @Input() commune!: string;
  @ViewChild('mapmanu', { static: true }) mapEl!: ElementRef;

  map!: L.Map;

  /* ================= GROUPES ================= */
  communesGroup = L.featureGroup();
  routesGroup = L.featureGroup();

  communesLayer: any = null;
  routesLayer: any = null;

  COMMUNES_DATA: any;
  routes_DATA: any;

  selectedLayer: any = null;


  douarsGroup = L.featureGroup();
  douarsLayer: any;
  DOUARS_DATA: any;
  douarIcon: any;

  legendRoutes: any;
  showRoutesLegend = true


  /* ================= STYLES ================= */
  styles = {
    normal: {
      color: '#FFD727',
      weight: 1,
      fillColor: '#E7561D',
      fillOpacity: 0.6
    },
    hover: { weight: 2 },
    select: {
      color: '#ffffff',
      weight: 1,
      fillColor: '#ffff006c',
      fillOpacity: 0.9
    }
  };

  /* ================= COULEURS  ================= */

  ROUTE_COLORS: Record<string, string> = {
    "Voie express": "#c4079b",
    "Route nationale": "#ff0000",
    "Route regionale": "#06c506",
    "Route provinciale": "#ff9c08",
    "Route communale": "#001aff",
    "Piste strategique": "#00e1ff",
    "Piste": "#000000",
    "Autre": "#999999"
  };
  /* ================= LIFECYCLE ================= */

  ngAfterViewInit(): void {

    requestAnimationFrame(() => {
      setTimeout(() => {
        this.initMap();

        // this.loadCommunes();
        this.loadOnlyCommune(this.commune);

        // 🔥 recalcul final
        setTimeout(() => {
          this.map.invalidateSize(true);
        }, 300);

      }, 300);
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['commune'] && this.map) {
      this.loadOnlyCommune(this.commune);
    }
  }

  /* ================= MAP ================= */
  initMap() {
    this.map = L.map(this.mapEl.nativeElement, {
      zoomControl: false, maxZoom: 28, minZoom: 9
    }).fitBounds([[27.853446850416578, -11.075024883810658], [29.347395162958822, -8.312120474470477]]);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '© Esri',
        maxZoom: 20
      }
    ).addTo(this.map);

    this.map.createPane('pane-communes');
    this.map.getPane('pane-communes')!.style.zIndex = '300';

    this.map.createPane('pane-routes');
    this.map.getPane('pane-routes')!.style.zIndex = '600';

    this.map.createPane('pane-douars');
    this.map.getPane('pane-douars')!.style.zIndex = '300';


    this.communesGroup.addTo(this.map);
    this.douarsGroup.addTo(this.map);
    this.routesGroup.addTo(this.map);


    L.control.layers(undefined, {
      'Communes': this.communesGroup,
      'Douars ': this.douarsGroup,
      'Routes': this.routesGroup,

    }, { collapsed: false }).addTo(this.map);

    // ===================== LEGEND ROUTES ===================== //

    const legendRoutes = new L.Control({ position: 'bottomright' });

    this.map.on('overlayadd', (e: any) => {
      if (e.name === 'Routes') {
        this.showRoutesLegend = true;
      }
    });

    this.map.on('overlayremove', (e: any) => {
      if (e.name === 'Routes') {
        this.showRoutesLegend = false;
      }
    });


    this.legendRoutes = Object.entries(this.ROUTE_COLORS).map(([label, color]) => ({
      label: label.replace('_', ' '),
      color,
      dash: label === 'Piste' || label === 'Piste_strategique'
    }));
  }


  /* ================= UTILS ================= */
  normalize(v: any) {
    return v?.toString().trim().toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }


  async fetchJSON(url: string) {
    const res = await fetch(url);
    return res.json();
  }

  /* ================= COMMUNE UNIQUE ================= */
  async loadOnlyCommune(communeName: string) {
    if (!communeName) return;

    this.COMMUNES_DATA ??= await this.fetchJSON('geojson/communes.geojson');
    const features = this.COMMUNES_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.NOM_COMMUN) === this.normalize(communeName) ||
      this.normalize(f.properties?.Commune_Fr) === this.normalize(communeName)
    );

    this.communesLayer &&
      this.communesGroup.removeLayer(this.communesLayer);

    this.communesLayer = L.geoJSON(
      { type: 'FeatureCollection', features } as GeoJSON.FeatureCollection,
      {
        pane: 'pane-communes',
        style: this.styles.select
      }
    );

    this.communesLayer.eachLayer((layer: any) => {
      const name =
        layer.feature.properties?.NOM_COMMUN ||
        layer.feature.properties?.Commune_Fr;

      layer.bindTooltip(
        `${name}`,
        {
          permanent: true,
          direction: 'right',
          className: 'commune-label1',
          sticky: true,
          offset: [80, 0]

        }
      );
    });
    this.communesGroup.addLayer(this.communesLayer);
    // Charger Layer Douars
    await this.showCommuneWithDouars(communeName);
    if (this.douarsLayer && this.douarsLayer.getLayers().length > 0) {
      this.map.fitBounds(this.douarsLayer.getBounds(), {
        padding: [30, 30],
        animate: true,
        duration: 0.8,
        maxZoom: 10,
      });
    }

    await this.showroutesLayer(communeName);
    if (this.communesLayer && this.communesLayer.getLayers().length > 0) {
      this.map.fitBounds(this.communesLayer.getBounds(), {
        padding: [30, 30],
        maxZoom: 10,
      });
    }
    if (this.routesLayer && this.routesLayer.getLayers().length > 0) {
      this.map.fitBounds(this.routesLayer.getBounds(), {
        padding: [30, 30],
        maxZoom: 10,
      });
    }
  }
  styleRoutes = (feature: any): L.PathOptions => {

    const type = feature.properties?.type_route || "Autre";

    let weight = 2; // valeur par défaut

    switch (type) {
      case 'Voie express':
        weight = 5;
        break;
      case 'Route nationale':
        weight = 4.5;
        break;

      case 'Route regionale':
        weight = 3.5;
        break;

      case 'Route provinciale':
        weight = 3;
        break;

      case 'Route communale':
        weight = 3;
        break;

      case 'Piste strategique':
        weight = 2.4;
        break;

      case 'Piste':
        weight = 2.4;
        break;

      default:
        weight = 2;
    }

    const style: L.PathOptions = {
      color: this.ROUTE_COLORS[type] || this.ROUTE_COLORS["Autre"],
      weight,
      opacity: 0.9
    };

    // Pistes en pointillés
    if (type === 'Piste' || type === 'Piste_strategique') {
      style.dashArray = '2,4';
    }

    return style;
  };

  /* ================= routes ================= */
  async showroutesLayer(communeName: string) {

    this.routes_DATA ??= await this.fetchJSON('geojson/VoirieV3.geojson');

    const routes = this.routes_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.commune) === this.normalize(communeName)
    );

    if (this.routesLayer) {
      this.routesGroup.removeLayer(this.routesLayer);
    }

    this.routesLayer = L.geoJSON(routes, {
      pane: 'pane-routes',

      style: this.styleRoutes,   // ✅ c’est ici que tes couleurs s’appliquent

      onEachFeature: (feature: any, layer: any) => {

        layer.bindPopup(`
        <div style="font-size:13px">
         <b>Commune :</b> ${feature.properties?.commune || '-'}<br>
          <b>Route :</b> ${feature.properties?.nom_fr || '-'}<br>
          <b>Type :</b> ${feature.properties?.type_route || '-'}<br>

        </div>
      `);

        layer.bindTooltip(
          feature.properties?.nom_fr ?? 'Route',
          { sticky: true }
        );

        // Effet hover
        layer.on('mouseover', () => {
          layer.setStyle({ weight: 7 });
        });

        layer.on('mouseout', () => {
          this.routesLayer.resetStyle(layer);
        });
      }
    });

    this.routesGroup.addLayer(this.routesLayer);
    this.routesLayer.bringToFront();
  }
  async showCommuneWithDouars(communeName: string) {


    this.DOUARS_DATA ??= await this.fetchJSON('geojson/Douars_PGuelmim.geojson');
    const douar = this.DOUARS_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.douar_commune) === this.normalize(communeName)
    );

    this.douarsLayer && this.douarsGroup.removeLayer(this.douarsLayer);
    this.douarIcon = L.icon({
      iconUrl: 'epingle.png', // chemin vers ton icône
      iconSize: [20, 20],
      iconAnchor: [15, 30],
      popupAnchor: [0, -30]
    });

    this.douarsLayer = L.geoJSON(douar, {
      pane: 'pane-douars',
      pointToLayer: (f, latlng) =>

        L.circleMarker(latlng, {
          radius: 7,
          fillColor: '#00883f',
          color: '#ffffff',
          weight: 1,
          fillOpacity: 1
        }),

      onEachFeature: (feature: any, layer: any) => {

        // 🟢 POPUP AU CLIC
        layer.bindPopup(`
             <b>Douar :</b> ${feature.properties?.['douar_nom'] ?? '-'}<br>
        <b>Commune :</b> ${feature.properties?.['douar_commune'] ?? '-'}<br>
        <b>Type :</b> ${feature.properties?.['douar_type'] ?? '-'}<br>
      `);

        // 🔵 (optionnel) tooltip au survol
        layer.bindTooltip(
          feature.properties?.['douar_nom'] ?? 'douar_commune',
          { sticky: true }
        );

        layer.openPopup();
      }

    });



    this.douarsGroup.addLayer(this.douarsLayer);
  }
}
