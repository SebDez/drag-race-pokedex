import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { QuizComponent } from './features/quiz/quiz.component';
import { AboutComponent } from './features/about/about.component';
import { AllStarComposerComponent } from './features/all-stars/all-star-composer.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'quiz', component: QuizComponent },
  { path: 'all-stars', component: AllStarComposerComponent },
  { path: 'about', component: AboutComponent },
  { path: '**', redirectTo: '' },
];
