import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { URL_INDICATEURS_JSON } from '../constants/app.constants';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class DataServiceService {

  URL_INDICATEURS_JSON = URL_INDICATEURS_JSON

  constructor(private http: HttpClient) { }

  getProvince(province: string) {
    return this.http
      .get<any>(this.URL_INDICATEURS_JSON)
      .pipe(
        map(data => data?.[province] ?? null)
      );
  }

  getDataIndicateurprovince() {
    return this.http.get<any>(this.URL_INDICATEURS_JSON).pipe(
      map(response => response?.province || [])
    );
  }
  getDataIndicateurRegion() {
    return this.http.get<any>(this.URL_INDICATEURS_JSON).pipe(
      map(response => response?.region || [])
    );
  }

  getDataIndicateurcommune(commune: any) {
    return this.http.get<any>(this.URL_INDICATEURS_JSON).pipe(
      map(response => response?.[commune] ?? {}));
  }

  getDataIndicateurCommunebySecteur(commune: any, secteur: any) {
    return this.http.get<any>(this.URL_INDICATEURS_JSON).pipe(
      map(response => response?.[commune]?.[secteur] ?? {}));
  }
  getDataIndicateurCiblageProvince(): Observable<Record<string, {
    Indicateur: string;
    Etatdeslieux: string;
    Ciblage: string;
  }>> {
    return this.http.get<Record<string, {
      Indicateur: string;
      Etatdeslieux: string;
      Ciblage: string;
    }>>('json/IndicateurCiblageProvince.json');
  }



  getCommunesGeoJson() {
    return this.http.get<any>('geojson/C_Abaynou.geojson');
  }

}
