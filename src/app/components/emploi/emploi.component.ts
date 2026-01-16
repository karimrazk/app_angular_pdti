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

const SOURCE_COLORS = {
  "Reseau conventionnelle": "red",                                        // red
  "Puit (oui/non)": "#4caf50",                                // vert
  "Camion citerne": "#9c27b0",                   // violet
  "Aine": "#f44336",                  // rouge
  "Autres": "#1e90ff",                                               // orang
};

@Component({
  selector: 'app-emploi',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './emploi.component.html',
  styleUrl: './emploi.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class EmploiComponent implements AfterViewInit, OnChanges {
  @Input() commune!: string;
  @ViewChild('mapemploi', { static: false }) mapEl!: ElementRef;

  map!: L.Map;

  communesGroup = L.featureGroup();
  santeGroup = L.featureGroup();
  gestionGroup = L.featureGroup();


  douarsGroup = L.featureGroup();
  douarsLayer: any;
  DOUARS_DATA: any;
  douarIcon: any;


  communesLayer: any;

  santeLayer: any;
  gestionLayer: any;

  COMMUNES_DATA: any;

  SANTE_DATA: any;
  GESTION_DATA: any;

  selectedLayer: any = null;
  showLegendDouars = true
  styles = {
    normal: {
      color: '#FFD727',
      weight: 1,
      fillColor: '#E7561D',
      fillOpacity: 0.6
    },
    hover: { weight: 2 },
    select: {
      color: '#00ff00',
      weight: 2,
      fillColor: '#ffff006c',
      fillOpacity: 0.9
    }
  };
  constructor() {

  }
  ngAfterViewInit(): void {
    console.log('ngAfterViewInit')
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
        maxZoom: 18
      }
    ).addTo(this.map);

    this.map.createPane('pane-communes');
    this.map.getPane('pane-communes')!.style.zIndex = '300';

    this.map.createPane('pane-douars');
    this.map.getPane('pane-douars')!.style.zIndex = '300';

    this.map.createPane('pane-sante');
    this.map.getPane('pane-sante')!.style.zIndex = '600';

    this.map.createPane('pane-gestion');
    this.map.getPane('pane-gestion')!.style.zIndex = '650';

    this.communesGroup.addTo(this.map);
    this.douarsGroup.addTo(this.map);
    this.santeGroup.addTo(this.map);
    this.gestionGroup.addTo(this.map);


    L.control.layers(undefined, {
      'Communes': this.communesGroup,
      'Douars': this.douarsGroup,

    }, { collapsed: false }).addTo(this.map);

    // ✅ LE BON ENDROIT
    setTimeout(() => {
      this.map.invalidateSize(true);
    }, 0);



    // ============== LEGEND DOUARS =========== //

    this.map.on('overlayadd', (e: any) => {
      if (e.name === 'Douars') {
        this.showLegendDouars = true;
      }


    });

    this.map.on('overlayremove', (e: any) => {
      if (e.name === 'Douars') {
        this.showLegendDouars = false;
      }
    });
    // ======================================== //
  }


  /* ================= UTILS ================= */
  normalize(v: any) {
    return v?.toString().trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  /* ================= FETCH ================= */
  async fetchJSON(url: string) {
    const res = await fetch(url);
    return res.json();
  }

  /* ================= COMMUNES ================= */
  async loadCommunes(communeName: string | null = null) {
    this.COMMUNES_DATA ??= await this.fetchJSON('geojson/communes.geojson');

    let features = this.COMMUNES_DATA.features;
    if (communeName) {
      features = features.filter((f: any) =>
        this.normalize(f.properties?.NOM_COMMUN) === this.normalize(communeName) ||
        this.normalize(f.properties?.Commune_Fr) === this.normalize(communeName)
      );
    }

    this.communesLayer && this.communesGroup.removeLayer(this.communesLayer);

    this.communesLayer = L.geoJSON(
      {
        type: 'FeatureCollection',
        features
      } as GeoJSON.FeatureCollection,
      {
        pane: 'pane-communes',
        style: this.styles.normal,
        onEachFeature: (feature: any, layer: any) => {
          layer.on({
            mouseover: () => layer.setStyle(this.styles.hover),
            mouseout: () =>
              layer !== this.selectedLayer &&
              layer.setStyle(this.styles.normal),


            click: () => {
              this.selectedLayer?.setStyle(this.styles.normal);
              this.selectedLayer = layer;
              layer.setStyle(this.styles.select);

              const name =
                feature.properties?.NOM_COMMUN ||
                feature.properties?.Commune_Fr;

              this.showCommuneWithSante(name);
            }
          });
        }
      }
    );


    this.communesGroup.addLayer(this.communesLayer);



    setTimeout(() => {
      this.map.invalidateSize(true);
    }, 200);
  }
  async loadOnlyCommune(communeName: string) {
    if (!communeName) return;

    this.COMMUNES_DATA ??= await this.fetchJSON('geojson/communes.geojson');

    const features = this.COMMUNES_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.NOM_COMMUN) === this.normalize(communeName) ||
      this.normalize(f.properties?.Commune_Fr) === this.normalize(communeName)
    );

    // Nettoyage
    if (this.communesLayer) {
      this.communesGroup.removeLayer(this.communesLayer);
      this.communesLayer = null;
    }

    // 🔥 UNE SEULE COMMUNE
    this.communesLayer = L.geoJSON(
      {
        type: 'FeatureCollection',
        features
      } as GeoJSON.FeatureCollection,
      {
        pane: 'pane-communes',
        style: this.styles.select // ⭐ directement sélectionnée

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

    // 🎯 Zoom précis
    this.map.fitBounds(this.communesLayer.getBounds(), {
      padding: [30, 30],
      maxZoom: 9,
      animate: true,
      duration: 0.8,
    });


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
    // 💧 Charger eau + gestion
    /* await this.showCommuneWithSante(communeName);

      if (this.santeLayer && this.santeLayer.getLayers().length > 0) {
        this.map.fitBounds(this.santeLayer.getBounds(), {
          padding: [30, 30],
          animate: true,
          duration: 0.8,
          maxZoom: 9,
        });
      }
  */

  }

  async showCommuneWithDouars(communeName: string) {


    this.DOUARS_DATA ??= await this.fetchJSON('geojson/Douars_PGuelmim.geojson');
    console.log('DATA DOUARS :    ' + this.DOUARS_DATA)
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

        L.marker(latlng, { icon: this.douarIcon }),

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
  async showCommuneWithSante(communeName: string) {
    console.log('Commune demandée:', communeName);
    this.SANTE_DATA ??= await this.fetchJSON('geojson/Sante.geojson');
    console.log('Exemple feature santé:', this.SANTE_DATA.features[0]);
    console.log('Exemple feature santé:', this.SANTE_DATA.features[0]);
    const sante = this.SANTE_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.Commune) === this.normalize(communeName)
    );
    console.log(' santé:', this.SANTE_DATA.features[0]);

    this.santeLayer && this.santeGroup.removeLayer(this.santeLayer);
    this.douarIcon = L.icon({
      iconUrl: 'carte1.png', // chemin vers ton icône
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -30]
    });

    this.santeLayer = L.geoJSON(sante, {
      pane: 'pane-sante',
      pointToLayer: (f, latlng) =>

        L.marker(latlng, { icon: this.douarIcon }),

      onEachFeature: (feature: any, layer: any) => {

        // 🟢 POPUP AU CLIC
        layer.bindPopup(`
           ${feature.properties?.['CSU1']
            ? `<b>CSU 1:</b> Centre de Santé Urbain de niveau 1 (CSU)<br>`
            : ''}
             ${feature.properties?.['CSU2']
            ? `<b>CSU 2:</b>Centre de Santé Urbain de niveau 2 (CSU)<br>`
            : ''}
              ${feature.properties?.['CSR1']
            ? `<b>CSU 1:</b> Centre de Santé Rural de niveau 1 (CSR)<br>`
            : ''}
            ${feature.properties?.['CSR2']
            ? `<b>CSR 2:</b> Centre de Santé Rural de niveau 2 (CSR)<br>`
            : ''}
             ${feature.properties?.['Dispensaire']
            ? `<b>Dispensaire</b><br>`
            : ''}
    `);

        // 🔵 (optionnel) tooltip au survol
        layer.bindTooltip(
          feature.properties?.['Commune'] ?? 'Commune',
          { sticky: true }
        );
      }
    });



    this.santeGroup.addLayer(this.santeLayer);
  }
}

