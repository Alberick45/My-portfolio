export const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** Put a problem into the contact form and take the visitor there. */
export const sendProblem = (text: string) => {
  window.dispatchEvent(new CustomEvent('problem:pick', { detail: text }));
  go('contact');
};
