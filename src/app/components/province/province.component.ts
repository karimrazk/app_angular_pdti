import {
  AfterViewInit,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import * as L from 'leaflet';
import * as GeoJSON from 'geojson';
import { CommonModule } from '@angular/common';
import { DataServiceService } from '../../services/data-service.service';
import { Router, RouterLink } from "@angular/router";



@Component({
  selector: 'app-province',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './province.component.html',
  styleUrl: './province.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class ProvinceComponent implements OnInit, AfterViewInit, OnChanges {

  @Input() commune!: string;
  @ViewChild('map', { static: true }) mapEl!: ElementRef;

  map!: L.Map;

  /* ================= GROUPES ================= */
  communesGroup = L.featureGroup();
  provinceGroup = L.featureGroup();
  provinceLabelGroup = L.layerGroup();

  communesLayer: any = null;
  provinceLayer: any = null;

  COMMUNES_DATA: any;
  province_DATA: any;

  selectedLayer: any = null;


  douarsGroup = L.featureGroup();
  douarsLayer: any;
  DOUARS_DATA: any;
  icon: any;

  dataIndicateurprovince: any = null;
  dataIndicateurRegion: any = null;


  etabLegend: any;
  showLegend = true
  showLegendDouars = true
  provinceCible = 'Guelmim';

  dataIndicateursCiblageProv!: {
    Indicateur: string | null;
    Etatdeslieux: string | null;
    Ciblage: string | null;
  };
  secteurSelected: any

  /* ================= STYLES ================= */
  styles = {
    normal: {
      color: '#fff717',
      weight: 2,
      fillColor: '#dfdfdfc8',
      fillOpacity: 0.6
    },
    hover: {
      weight: 2,
    },
    select: {
      color: '#00ff00',
      weight: 2,
      fillColor: '#ffff006c',
      fillOpacity: 0.9
    }

  };
  provinceSpecialStyle = {
    color: '#fff717',
    weight: 4,
    fillColor: '#219035',
    fillOpacity: 0.9
  };

  /* ================= COULEURS province ================= */
  ETAB_COLORS: Record<string, string> = {
    "Lycée qualifiant enseignement général": "#fa1403",
    "Lycée collègial enseignement général": "#9c27b0",
    "Ecole communautaire": "#f107b3",
    "Ecole primaire autonome": "#4caf50",
    "Secteur Scolaire Centre – Ecole mère": "#ff9800",
    "Satellite": "#1e90ff",
  };

  /* ================= LIFECYCLE ================= */
  ngOnInit(): void {
    //Called after the constructor, initializing input properties, and the first call to ngOnChanges.
    //Add 'implements OnInit' to the class.
    requestAnimationFrame(() => {
      setTimeout(() => {
        this.initMap();

        //this.loadCommunes();
        this.loadProvinces();
        //this.loadOnlyCommune(this.commune);

        // 🔥 recalcul final
        setTimeout(() => {
          this.map.invalidateSize(true);
        }, 300);

      }, 300);
    });
  }
  ngAfterViewInit(): void {

    requestAnimationFrame(() => {
      setTimeout(() => {
        if (this.map) {
          this.map.remove(); // ✅ TRÈS IMPORTANT
        }
        this.initMap();

        //this.loadCommunes();
        this.loadProvinces();
        //this.loadOnlyCommune(this.commune);

        // 🔥 recalcul final
        setTimeout(() => {
          this.map.invalidateSize(true);
        }, 300);

      }, 300);
    });
  }
  constructor(private dataService: DataServiceService, private router: Router) {
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.map) {
      //  this.loadCommunes();
      this.loadProvinces();
    }
    requestAnimationFrame(() => {
      setTimeout(() => {


        //this.loadCommunes();
        this.loadProvinces();
        //this.loadOnlyCommune(this.commune);

        // 🔥 recalcul final
        setTimeout(() => {
          this.map.invalidateSize(true);
        }, 300);

      }, 300);
    });
  }


  //import data indicateur province
  getDataIndicateurProvince() {
    return this.dataService.getDataIndicateurprovince().subscribe({
      next: data => {
        this.dataIndicateurprovince = data;
      },
      error: err => console.log("erreur getDataIndicateurprovince ", err)
    });
  }

  // import data indicateur region
  getDataIndicateurRegion() {
    return this.dataService.getDataIndicateurRegion().subscribe({
      next: data => {
        this.dataIndicateurRegion = data;

      },
      error: err => console.log("erreur dataIndicateurRegion ", err)
    });
  }

  getDataIndicateur() {
    this.getDataIndicateurRegion();

    this.getDataIndicateurProvince()
  }
  /* ================= MAP ================= */
  initMap() {
    this.map = L.map(this.mapEl.nativeElement, {
      zoomControl: false, maxZoom: 8, minZoom: 7
    }).fitBounds([[27.853446850416578, -10.075024883810658], [29.347395162958822, -8.312120474470477]]);


    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '© Esri',
        maxZoom: 18
      }
    ).addTo(this.map);

    this.map.createPane('pane-communes');
    this.map.getPane('pane-communes')!.style.zIndex = '300';

    this.map.createPane('pane-province');
    this.map.getPane('pane-province')!.style.zIndex = '600';

    this.map.createPane('pane-province-labels');
    this.map.getPane('pane-province-labels')!.style.zIndex = '1000';
    this.map.getPane('pane-province-labels')!.style.pointerEvents = 'none';
    this.map.createPane('pane-province-icons');
    this.map.getPane('pane-province-icons')!.style.zIndex = '1100';


    //this.communesGroup.addTo(this.map);
    //this.douarsGroup.addTo(this.map);
    this.provinceGroup.addTo(this.map);
    this.provinceLabelGroup.addTo(this.map);
    /*
        L.control.layers(undefined, {
          'Communes': this.communesGroup,
          'Douars': this.douarsGroup,
          'Etablissement scolaire ': this.provinceGroup,

        }, { collapsed: false }).addTo(this.map);
    */
  }
  getDataIndicateurCiblageProvince(secteur: string) {

    this.secteurSelected = secteur
    this.dataService.getDataIndicateurCiblageProvince().subscribe({
      next: (data) => {
        const secteurData = data[secteur];

        this.dataIndicateursCiblageProv = {
          Indicateur: secteurData?.Indicateur ?? null,
          Etatdeslieux: secteurData?.Etatdeslieux ?? null,
          Ciblage: secteurData?.Ciblage ?? null
        };

      },
      error: err =>
        console.error('Erreur getDataIndicateurCiblageProvince', err)
    });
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
  /* ================= PROVINCES ================= */
  async loadProvinces() {
    this.province_DATA ??= await this.fetchJSON('geojson/provincesRGON.geojson');
    const features = this.province_DATA.features;

    // Nettoyage
    if (this.provinceLayer) {
      this.provinceGroup.removeLayer(this.provinceLayer);
    }
    this.provinceLabelGroup.clearLayers();

    this.provinceLayer = L.geoJSON(
      {
        type: 'FeatureCollection',
        features
      } as GeoJSON.FeatureCollection,
      {
        pane: 'pane-province',

        /* ===== STYLE DYNAMIQUE ===== */
        style: (feature: any) => {
          const name = feature.properties?.province_f;

          if (this.normalize(name) === this.normalize(this.provinceCible)) {
            return this.provinceSpecialStyle; // ✅ UNE SEULE PROVINCE
          }

          return this.styles.normal; // autres provinces
        },

        onEachFeature: (feature: any, layer: any) => {

          /* ===== LABEL ===== */
          const label = feature.properties?.province_f;
          const center = layer.getBounds().getCenter();

          const marker = L.marker(center, {
            pane: 'pane-province-labels', // ✅ ICI
            interactive: false,
            icon: L.divIcon({
              className: 'province-label-wrapper',
              iconAnchor: [50, 20],
              html: ` <div class="province-label-box" style=" white-space: nowrap !important;display: inline-block !important;">
                         <span class="province-label-text fs-6 "> ${label} </span>
                      </div>  `
            })
          });
          this.icon = L.icon({
            iconUrl: 'epingle2.png',
            iconSize: [40, 40],
            iconAnchor: [80, 26], // pointe en bas
          });
          if (label === this.provinceCible) {
            const iconMarker = L.marker(center, {
              pane: 'pane-province-icons', // ✅ ICI
              interactive: false,
              icon: this.icon
            });
            this.provinceLabelGroup.addLayer(iconMarker);
          }

          this.provinceLabelGroup.addLayer(marker);

          /* ===== EVENTS ===== */
          layer.on({
            mouseover: () => {
              layer.setStyle(this.styles.hover);
            },

            mouseout: () => {
              const isTarget =
                this.normalize(label) === this.normalize(this.provinceCible);

              layer.setStyle(
                isTarget ? this.provinceSpecialStyle : this.styles.normal
              );
            },
            click: () => {
              this.router.navigate(['/communes']);
            }
          });
        }
      }
    );

    this.provinceGroup.addLayer(this.provinceLayer);

    setTimeout(() => {
      this.map.invalidateSize(true);
    }, 200);
  }



}
