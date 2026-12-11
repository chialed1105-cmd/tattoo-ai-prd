// Tattoo AI MVP integration reference; UI and native IME adapters are app-specific.
export const MAX_CHARACTERS = 1000;
const segmenter = new Intl.Segmenter(undefined, {granularity: 'grapheme'});
export const characters = text => [...segmenter.segment(text.replace(/\r\n/g, '\n'))].map(x => x.segment);
export const normalizeForMatch = text => text.normalize('NFKC').toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/gu, ' ').trim();
const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function detect(text, terms) {
  const input = normalizeForMatch(text);
  return terms.filter(item => {
    if (item.language !== 'en') return false;
    const term = normalizeForMatch(item.term);
    if (!term) return false;
    return item.match_mode === 'substring' ? input.includes(term)
      : new RegExp('(^|[^\\p{L}\\p{N}])' + escapeRegex(term) + '(?=$|[^\\p{L}\\p{N}])', 'u').test(input);
  });
}
// selectionStart/End are native string offsets; call after IME composition commits.
export function applyEdit(current, inserted, selectionStart=current.length, selectionEnd=selectionStart) {
  const prefix = current.slice(0, selectionStart), suffix = current.slice(selectionEnd);
  const capacity = Math.max(0, MAX_CHARACTERS-characters(prefix).length-characters(suffix).length);
  const accepted = characters(inserted).slice(0, capacity).join('');
  return {text: prefix + accepted + suffix, inserted: accepted, truncated: characters(inserted).length > capacity};
}
export class PromptGuard {
  constructor(terms) { this.terms=terms; this.text=''; this.matches=[]; this.bannerUntil=0; }
  update(text, now) {
    if (this.text === text) return this.state(now);
    this.text=text; this.matches=detect(text,this.terms);
    this.bannerUntil=this.matches.length ? now+3000 : 0;
    return this.state(now);
  }
  state(now, busy=false) {
    const count=characters(this.text).length;
    return {count, matches:this.matches, bannerVisible:this.matches.length>0 && now<this.bannerUntil,
      createDisabled:busy || this.matches.length>0 || count>MAX_CHARACTERS,
      empty:this.text.trim().length===0};
  }
  validateSubmit() {
    if (!this.text.trim()) return 'empty_prompt';
    if (characters(this.text).length>MAX_CHARACTERS) return 'too_long';
    if (detect(this.text,this.terms).length) return 'sensitive_prompt';
    return null; // Continue configuration, quota, active-task and submission checks.
  }
}
