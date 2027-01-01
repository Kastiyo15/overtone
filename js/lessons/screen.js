// Full-screen dialogs can hand over to one another; the page behind stays locked until the last one closes.
export const lockPage=()=>document.documentElement.classList.add('lesson-open');
export const unlockPage=()=>{if(!document.querySelector('dialog.lesson[open]'))document.documentElement.classList.remove('lesson-open');};
