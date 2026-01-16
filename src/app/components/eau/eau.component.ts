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
  selector: 'app-eau',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './eau.component.html',
  styleUrl: './eau.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})


export class EauComponent implements AfterViewInit, OnChanges {
  @Input() commune!: string;
  @ViewChild('mapeau', { static: true }) mapEl!: ElementRef;

  map!: L.Map;

  communesGroup = L.featureGroup();
  waterGroup = L.featureGroup();
  gestionGroup = L.featureGroup();
  systemedassainissementdesfoyersGroup = L.featureGroup();
  systemedadductionAEPdesfoyersGroup = L.featureGroup();


  douarsGroup = L.featureGroup();
  douarsLayer: any;
  DOUARS_DATA: any;
  douarIcon: any;


  communesLayer: any;
  waterLayer: any;
  gestionLayer: any;
  systemedassainissementdesfoyersLayer: any;
  systemedadductionAEPdesfoyersLayer: any;

  COMMUNES_DATA: any;
  WATER_DATA: any;
  GESTION_DATA: any;
  systemedassainissementdesfoyers_DATA: any;
  systemedadductionAEPdesfoyers_DATA: any;

  sourceicon: any;
  selectedLayer: any = null;

  tabLegend: any;
  showLegend = true;
  showLegendDouars = true;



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



    requestAnimationFrame(() => {
      setTimeout(() => {
        this.map.invalidateSize(true);
      }, 0);
    });

  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['commune'] && this.map && this.communesLayer) {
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

    this.map.createPane('pane-water');
    this.map.getPane('pane-water')!.style.zIndex = '600';

    this.map.createPane('pane-gestion');
    this.map.getPane('pane-gestion')!.style.zIndex = '650';

    this.map.createPane('pane-systemedassainissementdesfoyers');
    this.map.getPane('pane-systemedassainissementdesfoyers')!.style.zIndex = '660';

    this.map.createPane('pane-systemedadductionAEPdesfoyers');
    this.map.getPane('pane-systemedadductionAEPdesfoyers')!.style.zIndex = '670';


    this.map.createPane('pane-douars');
    this.map.getPane('pane-douars')!.style.zIndex = '400';




    this.communesGroup.addTo(this.map);

    this.waterGroup.addTo(this.map);
    //this.gestionGroup.addTo(this.map);
    //this.systemedassainissementdesfoyersGroup.addTo(this.map);
    //this.systemedadductionAEPdesfoyersGroup.addTo(this.map);
    this.douarsGroup.addTo(this.map);


    L.control.layers(undefined, {
      'Communes': this.communesGroup,
      'Douars ': this.douarsGroup,
      'Sources d’eau potable': this.waterGroup,
      'Gestion eau potable': this.gestionGroup,
      'système d\'assainissement des foyers': this.systemedassainissementdesfoyersGroup,
      'système d\'adduction AEP des foyers': this.systemedadductionAEPdesfoyersGroup,

    }, { collapsed: false }).addTo(this.map);

    // ✅ LE BON ENDROIT
    setTimeout(() => {
      this.map.invalidateSize(true);
    }, 0);
    // ===================== LEGEND SANTÉ ===================== //

    const legendSante = new L.Control({ position: 'bottomright' });

    this.map.on('overlayadd', (e: any) => {
      if (e.name === 'Etablissement sanitaire') {
        this.showLegend = true;
      }
      if (e.name === 'Douars') {
        this.showLegendDouars = true;
      }
    });

    this.map.on('overlayremove', (e: any) => {
      if (e.name === 'Etablissement sanitaire') {
        this.showLegend = false;
      }
      if (e.name === 'Douars') {
        this.showLegendDouars = false;
      }
    });

    this.tabLegend =
      [
        {
          label: "Sources d'eau potable",
          color: '#170ac9'
        },
        {
          label: "Gestion eau potable",
          color: '#ffae00'
        },
        {
          label: "système d'assainissement des foyers",
          color: 'rgb(108, 0, 58)'
        },
        {
          label: "système d'adduction AEP des foyers",
          color: '#00820b'
        }
      ]

    // legendSante.addTo(this.map);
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

              this.showCommuneWithWater(name);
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

    // 💧 Charger eau + gestion
    await this.showCommuneWithWater(communeName);
    await this.showCommuneWithsystemedassainissementdesfoyers(communeName);
    await this.showCommuneWithDouars(communeName);

    // 🎯 Zoom précis
    this.map.fitBounds(this.communesLayer.getBounds(), {
      padding: [30, 30],
      maxZoom: 10,
      animate: true,
      duration: 0.8,
    });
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

  async showCommuneWithWater(communeName: string) {

    this.WATER_DATA ??= await this.fetchJSON('geojson/eau1/Sourcedeaupotable.geojson');

    this.GESTION_DATA ??= await this.fetchJSON('geojson/eau1/Gestioneaupotable.geojson');

    const water = this.WATER_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.Commune) === this.normalize(communeName)
    );

    const gestion = this.GESTION_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.Commune) === this.normalize(communeName)
    );


    function getFillColor(properties: any): string {

      if (properties?.['Reseau conventionnelle (oui/non)'] === 'oui') {
        return SOURCE_COLORS['Reseau conventionnelle'];
      }

      if (properties?.['Puit (oui/non)'] === 'oui') {
        return SOURCE_COLORS['Puit (oui/non)'];
      }

      if (properties?.['Camion citerne'] === 'oui') {
        return SOURCE_COLORS['Camion citerne'];
      }

      if (properties?.['Aine'] === 'oui') {
        return SOURCE_COLORS['Aine'];
      }

      return SOURCE_COLORS['Autres'];
    }



    this.waterLayer && this.waterGroup.removeLayer(this.waterLayer);
    this.gestionLayer && this.gestionGroup.removeLayer(this.gestionLayer);

    this.waterLayer = L.geoJSON(water, {
      pane: 'pane-water',
      pointToLayer: (f, latlng) =>

        L.circleMarker(latlng, {
          radius: 6,
          fillColor: '#170ac9',
          color: '#fff',
          weight: 1,
          fillOpacity: 1,
          className: 'glow-point'
        }),


      onEachFeature: (feature: any, layer: any) => {

        // 🟢 POPUP AU CLIC
        layer.bindPopup(`
      <strong>💧 Source d’eau potable</strong><br>
      <hr style="margin:4px 0">
      <b>Douar :</b> ${feature.properties?.['Douar_Fr_Quartier_Fr'] ?? '-'}<br>
      <b>Commune :</b> ${feature.properties?.['Commune'] ?? '-'}<br>
      <b>Réseau :</b> ${feature.properties?.['Reseau_conventionnelle_oui_non'] ?? '-'}<br>
      <b>Aine :</b> ${feature.properties?.['Aine_oui_non'] ?? '-'}<br>
      <b>Puit :</b> ${feature.properties?.['Puit_oui_non'] ?? '-'}<br>
      <b>Camion citerne :</b> ${feature.properties?.['Camion_citerne_oui_non_Si_oui_nombre'] ?? '-'}<br>
      <b>Autres :</b> ${feature.properties?.['Autres_a_identifier'] ?? '-'}
    `);

        // 🔵 (optionnel) tooltip au survol
        layer.bindTooltip(
          feature.properties?.['Douar_Fr_Quartier_Fr'] ?? 'Source d’eau',
          { sticky: true }
        );
      }
    });

    this.gestionLayer = L.geoJSON(gestion, {
      pane: 'pane-gestion',
      pointToLayer: (f, latlng) =>
        L.circleMarker(latlng, {
          radius: 6,
          fillColor: '#ffae00',
          color: '#fff',
          weight: 1,
          fillOpacity: 1,
          className: 'glow-point'
        }),

      onEachFeature: (feature: any, layer: any) => {

        // 🟣 POPUP AU CLIC
        layer.bindPopup(`
      <strong>⚙️ Gestion eau potable</strong><br>
      <hr style="margin:4px 0">
      <b>Douar :</b> ${feature.properties?.['Douar_Fr_Quartier_Fr'] ?? '-'}<br>
      <b>Commune :</b> ${feature.properties?.['Commune'] ?? '-'}<br>
      <b>Association :</b> ${feature.properties?.['Association_oui_non'] ?? '-'}<br>
      <b>Commune (gestion) :</b> ${feature.properties?.['Commune_oui_non'] ?? '-'}<br>
      <b>SRM :</b> ${feature.properties?.['SRM_oui_non'] ?? '-'}<br>
      <b>Individuel :</b> ${feature.properties?.['Individuelle_oui_non'] ?? '-'}
    `);

        // 🔵 tooltip léger au survol
        layer.bindTooltip(
          feature.properties?.['Douar_Fr_Quartier_Fr'] ?? 'Gestion eau',
          { sticky: true }
        );
      }
    });


    this.waterGroup.addLayer(this.waterLayer);
    this.gestionGroup.addLayer(this.gestionLayer);
  }

  async showCommuneWithsystemedassainissementdesfoyers(communeName: string) {
    console.log("ttttttttttttttttttttttttttttttttttt")
    this.systemedadductionAEPdesfoyers_DATA ??= await this.fetchJSON('geojson/eau1/systemedadductionAEPdesfoyers1.geojson');
    console.log(
      'systemedadductionAEPdesfoyers_DATA =',
      JSON.stringify(this.systemedadductionAEPdesfoyers_DATA, null, 2)
    );
    this.systemedassainissementdesfoyers_DATA ??= await this.fetchJSON('geojson/eau1/systemedassainissementdesfoyers1.geojson');

    const systeme_dadductionAEPdesfoyers = this.systemedadductionAEPdesfoyers_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.Commune) === this.normalize(communeName)
    );

    const systeme_dassainissementdesfoyers = this.systemedassainissementdesfoyers_DATA.features.filter((f: any) =>
      this.normalize(f.properties?.Commune) === this.normalize(communeName)
    );

    function getFillColor(properties: any): string {

      if (properties?.['Reseau conventionnelle (oui/non)'] === 'oui') {
        return SOURCE_COLORS['Reseau conventionnelle'];
      }

      if (properties?.['Puit (oui/non)'] === 'oui') {
        return SOURCE_COLORS['Puit (oui/non)'];
      }

      if (properties?.['Camion citerne'] === 'oui') {
        return SOURCE_COLORS['Camion citerne'];
      }

      if (properties?.['Aine'] === 'oui') {
        return SOURCE_COLORS['Aine'];
      }

      return SOURCE_COLORS['Autres'];
    }



    this.systemedadductionAEPdesfoyersLayer && this.systemedadductionAEPdesfoyersGroup.removeLayer(this.systemedadductionAEPdesfoyersLayer);
    this.systemedassainissementdesfoyersLayer && this.systemedassainissementdesfoyersGroup.removeLayer(this.systemedassainissementdesfoyersLayer);
    this.sourceicon = L.icon({
      iconUrl: 'source.png', // chemin vers ton icône
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -30]
    });

    this.systemedadductionAEPdesfoyersLayer = L.geoJSON(systeme_dadductionAEPdesfoyers, {
      pane: 'pane-systemedadductionAEPdesfoyers',
      pointToLayer: (f, latlng) =>

        L.circleMarker(latlng, {
          radius: 6,
          fillColor: '#00820b',
          color: '#fff',
          weight: 1,
          fillOpacity: 1,
          className: 'glow-point'
        }),

      onEachFeature: (feature: any, layer: any) => {

        // 🟢 POPUP AU CLIC
        layer.bindPopup(`
      <strong>💧 Systeme d'adduction AEP des foyers</strong><br>
      <hr style="margin:4px 0">
      <b>Commune :</b> ${feature.properties?.['Commune'] ?? '-'}<br>
      <b>Douar  :</b> ${feature.properties?.['Douar_Fr_Quartier_Fr'] ?? '-'}<br>

      <b>Nbre foyers disposants de Branchement Individuel (BI)  :</b> ${feature.properties?.['Nbre_foyers_disposants_de_Branchement_Individuel'] ?? '-'}<br>
      <b>Nbre foyers desservis par Borne Fontaine (BF) :</b> ${feature.properties?.['Nbrefoyers_desservis_par_Borne_Fontaine'] ?? '-'}<br>
      <b>Nbre foyers avec un dispositif Autonome (Matfya,Citernes,…) :</b> ${feature.properties?.['Nbrefoyersavecun_dispositif_Autonome'] ?? '-'}<br>
      <b>Temps de stockage de l'eau potable (en heure) :</b> ${feature.properties?.['Tempsde_stockage_eaupotable'] ?? '-'}<br>
      <b>Longueur de réseau AEP vétuste  :</b> ${feature.properties?.['Longueurde_reseauAEPvetuste'] ?? '-'}<br>
      <b>Taux d’accès à l’eau potable (%) :</b> ${feature.properties?.['Taux_dacces_a_Eaupotable'] ?? '-'}<br>

    `);

        // 🔵 (optionnel) tooltip au survol
        layer.bindTooltip(
          feature.properties?.['Douar_Fr_Quartier_Fr'] ?? 'Systeme d adduction AEP des foyers',
          { sticky: true }
        );
      }
    });

    this.systemedassainissementdesfoyersLayer = L.geoJSON(systeme_dassainissementdesfoyers, {
      pane: 'pane-systemedassainissementdesfoyers',
      pointToLayer: (f, latlng) =>
        L.circleMarker(latlng, {
          radius: 6,
          fillColor: 'rgb(108, 0, 58)',
          color: '#fff',
          weight: 1,
          fillOpacity: 1,
          className: 'glow-point'
        }),

      onEachFeature: (feature: any, layer: any) => {

        // 🟣 POPUP AU CLIC
        layer.bindPopup(`
  <strong>⚙️ Système d'assainissement des foyers</strong><br>
  <hr style="margin:4px 0">

  <b>Douar :</b> ${feature.properties?.['Douar_Fr_Quartier_Fr'] ?? '-'}<br>
  <b>Commune :</b> ${feature.properties?.['Commune'] ?? '-'}<br>

  <b>Foyers raccordés aux réseaux publics :</b>
  ${feature.properties?.['Nbre_foyers_raccordes_aux_reseaux_publics'] ?? '-'}<br>

  <b>Foyers avec dispositif autonome (fosse / puits perdus) :</b>
  ${feature.properties?.['Nbre_foyers_avec_un_dispositif_Autonome_(Fosse_puits_perdus)'] ?? '-'}<br>

  <b>Foyers sans aucun dispositif :</b>
  ${feature.properties?.['Nbre_foyers_ne_disposant_daucun_dispositif'] ?? '-'}<br>

  <b>Longueur du réseau vétuste (m) :</b>
  ${feature.properties?.['Longueur_du_reseau_dassainissement_liquide_existant_en_etat_vetuste'] ?? '-'}<br>

  <b>Taux de raccordement :</b>
  ${feature.properties?.['Taux_de_raccordement_a_lassainissement_liquide'] ?? '-'}<br>

  ${feature.properties?.['Nombre_des_STEP_existantes'] > 0
            ? `<b>Nombre des STEP existantes :</b> ${feature.properties['Nombre_des_STEP_existantes']}<br>`
            : ''
          }
`);


        // 🔵 tooltip léger au survol
        layer.bindTooltip(
          feature.properties?.['Douar_Fr_Quartier_Fr'] ?? 'Taux_de_raccordement_a_lassainissement_liquide',
          { sticky: true }
        );
      }
    });


    this.systemedassainissementdesfoyersGroup.addLayer(this.systemedassainissementdesfoyersLayer);
    this.systemedadductionAEPdesfoyersGroup.addLayer(this.systemedadductionAEPdesfoyersLayer);
  }
}
