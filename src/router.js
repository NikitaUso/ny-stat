import { createRouter, createWebHashHistory } from 'vue-router';



import GeneralQuizView from './views/GeneralQuizView.vue';
import GeneralFlashcardsView from './views/GeneralFlashcardsView.vue';
import PairingView from './views/PairingView.vue';
import MoreExercisesView from './views/MoreExercisesView.vue';
import Tentor3View from './views/Tentor3View.vue';
import GenereradeTentorView from './views/GenereradeTentorView.vue';
import ExamGeneratorView from './views/ExamGeneratorView.vue';

const routes = [
  // { path: '/quiz', component: QuizView },
  { path: '/tentagenerator', component: ExamGeneratorView },
  { path: '/genererade-tentor', component: GenereradeTentorView },
  { path: '/quiz', component: GeneralQuizView },
  { path: '/flashcards', component: GeneralFlashcardsView },
  { path: '/para-ihop', component: PairingView },
  { path: '/fler-ovningar', component: MoreExercisesView },
  { path: '/korsord', component: Tentor3View },
  { path: '/tentor/3', redirect: '/korsord' },
  { path: '/', redirect: '/quiz' },
  { path: '/:pathMatch(.*)*', redirect: '/quiz' }
];

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes
});

export default router;
