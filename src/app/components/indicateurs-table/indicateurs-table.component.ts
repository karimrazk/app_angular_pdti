import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';

export interface Indicateur {
  province: string;
  commune: string;
  axe: string;
  sousAxe: string;
  indicateur: string;


  valeurGlobale: string;
  valeurHommes: number | null;
  valeurFemmes: number | null;

  valeurProvinciale: string;
  valeurRegionale: string;
  valeurNationale: string;

  priorite: string;
  valeurCible: string;
}

@Component({
  selector: 'app-indicateurs-table',
  standalone: true,
  imports: [
    CommonModule,
    HttpClientModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatSelectModule,
    MatInputModule
  ],
  templateUrl: './indicateurs-table.component.html',
  styleUrls: ['./indicateurs-table.component.scss']
})
export class IndicateursTableComponent implements OnInit, AfterViewInit {

  displayedColumns: string[] = [
    'commune',
    'axe',
    'sousAxe',
    'indicateur',
    'valeurGlobale',
    'valeurHommes',
    'valeurFemmes',
    'valeurProvinciale',
    'valeurRegionale',
    'valeurNationale',
    'priorite',
    'valeurCible'
  ];

  dataSource = new MatTableDataSource<Indicateur>([]);

  communes: string[] = [];
  axes: string[] = [];
  sousAxes: string[] = [];
  indicateursData: string[] = [];

  selectedIndicateur = '';
  selectedCommune = '';
  selectedAxe = '';
  selectedSousAxe = '';

  URL = 'json/Matrice_indicateurs.json';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    this.loadData();
  }
  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }
  loadData() {
    this.http
      .get<Indicateur[]>(this.URL)
      .subscribe(data => {
        this.dataSource.data = data;
        console.log(this.dataSource.data)

        this.communes = [...new Set(data.map(d => d.commune))];
        this.axes = [...new Set(data.map(d => d.axe))];
        this.sousAxes = [...new Set(data.map(d => d.sousAxe))];
        this.indicateursData = this.indicateursData = [...new Set(data.map(d => d.indicateur))]
          .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));

        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
      });
  }

  applyFilters() {
    this.dataSource.filterPredicate = (data: Indicateur) =>
      (!this.selectedCommune || data.commune === this.selectedCommune) &&
      (!this.selectedAxe || data.axe === this.selectedAxe) &&
      (!this.selectedSousAxe || data.sousAxe === this.selectedSousAxe) &&
      (!this.selectedIndicateur || data.indicateur === this.selectedIndicateur);

    this.dataSource.filter = Math.random().toString(); // trigger
  }
}
