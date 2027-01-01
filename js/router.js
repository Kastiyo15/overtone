export const ROUTES=Object.freeze(['home','learn','train','explore','progress']);
// Progress and More practice are reached from Path, so Path stays marked.
const PARENT={progress:'learn',train:'learn'};
export const routeFromHash=hash=>ROUTES.includes(hash.slice(1))?hash.slice(1):'home';
export function connectRouter({win=window,doc=document,onRoute=()=>{}}={}){
 let active=null;
 function render(){
  const route=routeFromHash(win.location.hash);
  if(route===active)return;
  const previous=active;active=route;
  for(const section of doc.querySelectorAll('[data-page]'))section.hidden=section.dataset.page!==route;
  for(const link of doc.querySelectorAll('[data-route]')){if(link.dataset.route===route)link.setAttribute('aria-current','page');else if(link.dataset.route===PARENT[route])link.setAttribute('aria-current','true');else link.removeAttribute('aria-current');}
  onRoute(route,previous);
 }
 win.addEventListener('hashchange',render);render();
 return {destroy(){win.removeEventListener('hashchange',render);}};
}
