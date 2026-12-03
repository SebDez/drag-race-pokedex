import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import { ContestantsDataProvider } from './contestants.provider';
import { Contestant } from '../models/contestant.model';
import type { ContestantsQuery } from '../models/query.model';
import type { ContestantsFetchResult } from '../models/fetch-results.model';
import type {
  ContestantsExtractDto,
  ContestantsExtractMetaDto,
} from '../models/contestant.dto';
import { mapContestantsExtract } from '../utils/contestant.mapper';
import { ContestantQueryEngine } from '../utils/contestant-query.engine';

@Injectable({ providedIn: 'root' })
export class LocalJsonContestantsProvider extends ContestantsDataProvider {
  private readonly dataPath = '/data/contestants_extract.json';
  private readonly queryEngine = new ContestantQueryEngine();
  private extract$: Observable<ContestantsExtractDto> | null = null;
  private contestants$: Observable<Contestant[]> | null = null;

  constructor(private http: HttpClient) {
    super();
  }

  override queryContestants(query: ContestantsQuery): Observable<ContestantsFetchResult> {
    return this.getRawContestants$().pipe(map((all) => this.queryEngine.buildResult(all, query)));
  }

  override getAllContestants(): Observable<Contestant[]> {
    return this.getRawContestants$();
  }

  override getExtractMeta(): Observable<ContestantsExtractMetaDto | null> {
    return this.getExtract$().pipe(map((data) => data?.meta ?? null));
  }

  private getExtract$(): Observable<ContestantsExtractDto> {
    if (!this.extract$) {
      this.extract$ = this.http.get<ContestantsExtractDto>(this.dataPath).pipe(
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.extract$;
  }

  private getRawContestants$(): Observable<Contestant[]> {
    if (!this.contestants$) {
      this.contestants$ = this.getExtract$().pipe(
        map((data) => mapContestantsExtract(data)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.contestants$;
  }
}
