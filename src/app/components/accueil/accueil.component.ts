import { Component, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterLink } from '@angular/router';
import { DataServiceService } from '../../services/data-service.service';
import { PROVINCE_GUELMIM } from '../../constants/app.constants';
@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss'
})
export class AccueilComponent implements OnInit {

  selected: any = null;
  mapUrl!: SafeResourceUrl;
  dataIndicateurprovince: any = null;
  dataIndicateurRegion: any = null;


  constructor(private sanitizer: DomSanitizer, private dataService: DataServiceService) { }

  ngOnInit(): void {

    // iframe sécurisé Angular
    this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      'maps/province/index.html'
    );

    // écoute des messages venant de la carte
    window.addEventListener('message', (event) => {

      if (!event.data || !event.data.action) return;

      if (event.data.action === 'showRegionInfo') {
        this.selected = {
          type: 'Region',
          nomFr: event.data.nomFr,
          nomAr: event.data.nomAr,
          chefLieu: event.data.chefLieu
        };
        this.getDataIndicateurRegion();
      }

      if (event.data.action === 'showProvinceInfo') {
        this.selected = {
          type: 'Province',
          nomFr: event.data.nomFr,
          nomAr: event.data.nomAr
        };
        this.getDataIndicateurProvince();
      }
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

}
