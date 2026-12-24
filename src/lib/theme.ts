export type Theme = 'dark' | 'light'

/** Choix explicite du visiteur (bouton Clair / Sombre). Absent : on suit l'appareil. */
export const THEME_KEY = 'cp-theme'

/** Exécuté dans <head> avant l'affichage, pour ne jamais montrer le mauvais thème. */
export const THEME_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}
if(t!=='light'&&t!=='dark'){t=window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}
document.documentElement.setAttribute('data-theme',t)})()`
