import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { DataServiceService } from '../../services/data-service.service';

@Component({
  selector: 'app-communes',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './communes.component.html',
  styleUrl: './communes.component.scss'
})
export class CommunesComponent implements OnInit, OnDestroy {

  mapUrl!: SafeResourceUrl;
  selected: any = null;

  dataIndicateurprovince: any = null;
  dataIndicateurcommune: any = null;

  @ViewChild('mapIframe', { static: false })
  mapIframe!: ElementRef<HTMLIFrameElement>;

  constructor(
    private router: Router,
    private sanitizer: DomSanitizer,
    private dataService: DataServiceService
  ) { }

  // ===================== LISTENER =====================
  private messageListener = (event: MessageEvent) => {

    if (!event.data) return;

    // 📍 clic sur polygone
    if (event.data.action === 'communeInfo') {
      this.selected = {
        type: 'Commune',
        nomFr: event.data.nomFr,
        id: event.data.id
      };
      this.getDataIndicateurCommune();
    }

    // 👉 clic sur "Voir"
    if (event.data.action === 'goToCommune') {
      const communeFr = event.data.communeFr;
      this.router.navigate(['/communes', communeFr]);
    }
  };

  // ===================== INIT =====================
  ngOnInit(): void {
    // this.selected = null;

    this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      'maps/TousLesCommunes4/index.html'
    );

    window.addEventListener('message', this.messageListener);

    this.getDataIndicateurProvince();

  }



  // ===================== DATA =====================
  getDataIndicateurCommune() {
    if (!this.selected?.nomFr) return;

    this.dataService.getDataIndicateurcommune(this.selected.nomFr).subscribe({
      next: data => {
        this.dataIndicateurcommune = data?.general ?? [];

      },
      error: err => console.log('Erreur indicateur commune', err)
    });
  }

  getDataIndicateurProvince() {
    this.dataService.getDataIndicateurprovince().subscribe({
      next: data => {
        this.dataIndicateurprovince = data
      },
      error: err => console.log('Erreur indicateur province', err)
    });
  }

  // ===================== RESET =====================
  resetselectedLayer() {

    this.selected = null;
    this.dataIndicateurcommune = null;

    this.mapIframe.nativeElement.contentWindow?.postMessage(
      { action: 'resetSelection' },
      '*'
    );
  }

  ngOnDestroy(): void {
    window.removeEventListener('message', this.messageListener);
    this.selected = null
  }
}
