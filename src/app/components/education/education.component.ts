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
  selector: 'app-education',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './education.component.html',
  styleUrl: './education.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class EducationComponent implements AfterViewInit, OnChanges {

  @Input() commune!: string;
  @ViewChild('map', { static: true }) mapEl!: ElementRef;

  map!: L.Map;

  /* ================= GROUPES ================= */
  communesGroup = L.featureGroup();
  COMMUNES_DATA: any;
  communesLayer: any = null;

  educationGroup = L.featureGroup();
  educationLayer: any = null;
  EDUCATION_DATA: any;

  selectedLayer: any = null;


  douarsGroup = L.featureGroup();
  douarsLayer: any;
  DOUARS_DATA: any;
  douarIcon: any;

  darTalibGroup = L.featureGroup();
  darTalibLayer: any;
  DARTALIB_DATA: any;
  darTalibIcon: any;

  etabLegend: any;
  showLegend = true
  showLegendDouars = true
  showLegendDartalib = true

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
      color: '#00ff00',
      weight: 2,
      fillColor: '#ffff006c',
      fillOpacity: 0.9
    }
  };

  /* ================= COULEURS EDUCATION ================= */
  ETAB_COLORS: Record<string, string> = {
    "Lycée qualifiant enseignement général": "#fa1403",
    "Lycée collègial enseignement général": "#9c27b0",
    "Ecole communautaire": "#f107b3",
    "Ecole primaire autonome": "#4caf50",
    "Secteur Scolaire Centre – Ecole mère": "#ff9800",
    "Satellite": "#1e90ff",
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
        maxZoom: 18
      }
    ).addTo(this.map);

    this.map.createPane('pane-communes');
    this.map.getPane('pane-communes')!.style.zIndex = '300';

    this.map.createPane('pane-education');
    this.map.getPane('pane-education')!.style.zIndex = '600';

    this.map.createPane('pane-douars');
    this.map.getPane('pane-douars')!.style.zIndex = '300';
    this.map.createPane('pane-dartalib');
    this.map.getPane('pane-dartalib')!.style.zIndex = '200';


    this.communesGroup.addTo(this.map);
    this.douarsGroup.addTo(this.map);
    this.educationGroup.addTo(this.map);
    this.darTalibGroup.addTo(this.map);

    L.control.layers(undefined, {
      'Communes': this.communesGroup,
      'Douars': this.douarsGroup,
      'Etablissement scolaire ': this.educationGroup,
      'Dar Talib/a': this.darTalibGroup,

    }, { collapsed: false }).addTo(this.map);

    // ===================================legend =====================================//
    const legendEtab = new L.Control({ position: 'bottomright' });

    this.map.on('overlayadd', (e: any) => {
      if (e.name === 'Etablissement scolaire ') {
        this.showLegend = true;
      }
      if (e.name === 'Douars') {
        this.showLegendDouars = true;
      }
      if (e.name === 'Dar Talib/a') {
        this.showLegendDartalib = true;
      }

    });

    this.map.on('overlayremove', (e: any) => {
      if (e.name === 'Etablissement scolaire ') {
        this.showLegend = false;
      }
      if (e.name === 'Douars') {
        this.showLegendDouars = false;
      }
      if (e.name === 'Dar Talib/a') {
        this.showLegendDartalib = false;
      }
    });
    this.etabLegend = Object.entries(this.ETAB_COLORS).map(([label, color]) => ({
      label,
      color
    }));
    legendEtab.onAdd = () => {
      const div = L.DomUtil.create('div');
      div.className = 'leaflet-bar legend-etab';   // 🔥 IMPORTANT

      L.DomEvent.disableClickPropagation(div);
      L.DomEvent.disableScrollPropagation(div);

      let html = '<strong>🏫 Établissements scolaires</strong>';

      Object.entries(this.ETAB_COLORS).forEach(([type, color]) => {
        html += `
      <div class="legend-item">
        <span class="legend-dot" style="background:${color}"></span>
        ${type}
      </div>
    `;
      });

      div.innerHTML = html;
      return div;
    };

    //legendEtab.addTo(this.map);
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
    await this.loadDarTalib(communeName);
    if (this.darTalibLayer && this.darTalibLayer.getLayers().length > 0) {
      this.map.fitBounds(this.darTalibLayer.getBounds(), {
        padding: [30, 30],
        animate: true,
        duration: 0.8,
        maxZoom: 10,
      });
    }

    await this.showEducationLayer(communeName);
    if (this.communesLayer && this.communesLayer.getLayers().length > 0) {
      this.map.fitBounds(this.communesLayer.getBounds(), {
        padding: [30, 30],
        maxZoom: 10,
      });
    }
    if (this.educationLayer && this.educationLayer.getLayers().length > 0) {
      this.map.fitBounds(this.educationLayer.getBounds(), {
        padding: [30, 30],
        maxZoom: 10,
      });
    }
  }

  /* ================= EDUCATION ================= */
  async showEducationLayer(communeName: string) {

    this.EDUCATION_DATA ??= await this.fetchJSON('geojson/EducationV5.geojson');

    const education = this.EDUCATION_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.LL_COM) === this.normalize(communeName),
    );

    this.educationLayer &&
      this.educationGroup.removeLayer(this.educationLayer);

    this.educationLayer = L.geoJSON(
      education,
      {
        pane: 'pane-education',
        pointToLayer: (f, latlng) =>
          L.circleMarker(latlng, {
            radius: 7,
            fillColor: this.ETAB_COLORS[f.properties?.LL_NETAB] || '#999',
            color: '#fff',
            weight: 1,
            fillOpacity: 1
          }),

        onEachFeature: (feature: any, layer: any) => {

          layer.bindPopup(`
            <strong>🏫 Établissement scolaire</strong><br>
            <hr style="margin:4px 0">
            <b>Nom :</b> ${feature.properties?.NOM_Latin_ETABA ?? '-'}<br>
            <b>Type :</b> ${feature.properties?.LL_NETAB ?? '-'}<br>
            <b>Commune :</b> ${feature.properties?.LL_COM ?? '-'}<br>
             <b>Assainisment :</b> ${feature.properties?.D_Assainisment ?? '-'}<br>
             <b>Internet :</b> ${feature.properties?.D_Internet ?? '-'}<br>
             <b>Cloture :</b> ${feature.properties?.D_Cloture ?? '-'}<br>
             <b>EAU POTABLE :</b> ${feature.properties?.D_EAU_POTABLE ?? '-'}<br><hr>

             ${feature.properties?.education_Nb_Eleve_Fille
              ? `<b>Nombre des élèves (Fille) :</b> ${feature.properties.education_Nb_Eleve_Fille}`
              : ''}
              ${feature.properties?.education_Nb_Eleve_Garçon
              ? `<br><b>Nombre des élèves (Garçon) :</b> ${feature.properties.education_Nb_Eleve_Garçon}`
              : ''}
            ${feature.properties?.education_Desserte_transport_scolaire
              ? `<br><b>Transport scolaire :</b> ${feature.properties.education_Desserte_transport_scolaire}`
              : ''}
          `);

          layer.bindTooltip(
            feature.properties?.LL_NETAB ?? 'Établissement',
            { sticky: true }
          );
        }
      }
    );

    this.educationGroup.addLayer(this.educationLayer);
    this.educationLayer.bringToFront();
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

  async loadDarTalib(communeName: string) {


    this.DARTALIB_DATA ??= await this.fetchJSON('geojson/DarTalib.geojson');
    const dartalib = this.DARTALIB_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.Commune) === this.normalize(communeName)
    );

    this.darTalibLayer && this.darTalibGroup.removeLayer(this.darTalibLayer);
    this.darTalibIcon = L.icon({
      iconUrl: 'epingle1.png', // chemin vers ton icône
      iconSize: [25, 25],
      // iconAnchor: [15, 30],
      //popupAnchor: [0, -30]
    });

    this.darTalibLayer = L.geoJSON(dartalib, {
      pane: 'pane-dartalib',
      pointToLayer: (f, latlng) =>

        L.marker(latlng, { icon: this.darTalibIcon }),

      onEachFeature: (feature: any, layer: any) => {

        layer.bindPopup(`
                          <b>Commune :</b> ${feature.properties?.Commune ?? '-'}<br>
                          <b>Nom :</b> ${feature.properties?.Nom_equipementAR ?? '-'}<br>
                          <b>Adresse :</b> ${feature.properties?.adresse ?? '-'}<br>
                        `);

        // 🔵 (optionnel) tooltip au survol
        layer.bindTooltip(
          feature.properties?.Nom_equipementAR ?? 'Dar Talib',
          { sticky: true }
        );

        layer.openPopup();
      }

    });



    this.darTalibGroup.addLayer(this.darTalibLayer);
  }
}
