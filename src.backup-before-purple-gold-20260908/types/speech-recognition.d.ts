// Deferred-items follow-up -- voice search. The Web Speech API's
// `SpeechRecognition` isn't part of TypeScript's own `lib.dom.d.ts`
// (still non-standard/vendor-prefixed in most browsers), so this app
// declares just the minimal surface advanced-search-browser.tsx
// actually calls, rather than pulling in a third-party `@types` package
// for one small feature-detected UI control.
interface SpeechRecognitionResultLike {
  transcript: string;
}

interface SpeechRecognitionEventLike extends Event {
  results: { [index: number]: { [index: number]: SpeechRecognitionResultLike } };
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

interface Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}
