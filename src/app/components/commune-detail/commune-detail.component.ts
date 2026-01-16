import {

  AfterViewInit,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DataServiceService } from '../../services/data-service.service';
import { PROVINCE_GUELMIM } from '../../constants/app.constants';
import { EauComponent } from '../eau/eau.component';
import { EducationComponent } from '../education/education.component';
import { SanteComponent } from '../sante/sante.component';
import { EmploiComponent } from '../emploi/emploi.component';
import { ManuComponent } from '../manu/manu.component';

@Component({
  selector: 'app-commune-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, EauComponent, EducationComponent, SanteComponent, EmploiComponent, ManuComponent],
  templateUrl: './commune-detail.component.html',
  styleUrl: './commune-detail.component.scss'

})
export class CommuneDetailComponent implements OnInit, OnDestroy {

  activeTab: 'emploi' | 'education' | 'sante' | 'eau' | 'manu' = 'emploi';



  province = PROVINCE_GUELMIM;
  commune!: string;
  provinceData: any;
  dataIndicateurCommunebySecteur: any;
  dataIndicateur: any

  @ViewChild(EauComponent)
  eauComponent!: EauComponent;

  @ViewChild(EducationComponent)
  educationComponent!: EducationComponent;

  @ViewChild(SanteComponent)
  santeComponent!: SanteComponent;

  @ViewChild(EmploiComponent)
  emploiComponent!: EmploiComponent;

  @ViewChild(ManuComponent)
  manuComponent!: ManuComponent;

  // @ViewChild(ManuComponent)   manuComponent!: ManuComponent;

  constructor(
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer,
    private dataService: DataServiceService
  ) { }


  ngOnInit(): void {

    // 2️⃣ Récupérer la commune depuis l’URL
    this.route.paramMap.subscribe(params => {
      this.commune = params.get('commune')!;
      this.setActiveTab(this.activeTab)
    });

  }


  // ===================== ONGLET =====================
  setActiveTab(tab: 'emploi' | 'education' | 'sante' | 'eau' | 'manu') {
    this.activeTab = tab;
    console.log(this.activeTab)
    requestAnimationFrame(() => {
      setTimeout(() => {
        if (tab === 'sante') {
          this.santeComponent?.map?.invalidateSize(true);
        }
        if (tab === 'eau') {
          this.eauComponent?.map?.invalidateSize(true);
        }
        if (tab === 'education') {
          this.educationComponent?.map?.invalidateSize(true);
        }
        if (tab === 'emploi') {
          this.emploiComponent?.map?.invalidateSize(true);
        }
        if (tab === 'manu') {
          this.manuComponent?.map?.invalidateSize(true);
        }
      }, 100); // petit délai suffit
    });

    this.getDataIndicateurCommuneBySecteur(this.commune, tab);
    this.getDataIndicateurCommuneBySecteurCiblageAction(this.commune, tab);
  }
  // ===================== DATA =====================
  getDataIndicateurCommuneBySecteur(commune: string, secteur: string) {
    if (!commune) return;

    this.dataService.getDataIndicateurcommune(commune).subscribe({
      next: data => {
        // this.dataIndicateurCommunebySecteur = data?.[secteur]?.general ?? [];
        const secteurData = data?.[secteur];
        this.dataIndicateurCommunebySecteur = {
          commune,
          general: secteurData?.general,
          indicateur: secteurData?.indicateur?.value ?? null,
          ciblage: secteurData?.ciblage?.value ?? null
        };

      },
      error: err => console.error('Erreur indicateurs', err)
    });
  }
  getDataIndicateurCommuneBySecteurCiblageAction(commune: string, secteur: string) {
    if (!commune) return;

    this.dataService.getDataIndicateurcommune(commune).subscribe({
      next: data => {
        const secteurData = data?.[secteur];
        this.dataIndicateur = {
          commune,
          indicateur: secteurData?.indicateur?.value ?? null,
          ciblage: secteurData?.ciblage?.value ?? null
        };

      },
      error: err => console.error('Erreur indicateurs', err)
    });
  }

  ngOnDestroy(): void {


  }
}
