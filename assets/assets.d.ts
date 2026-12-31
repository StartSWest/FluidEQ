type Styles = Record<string, string>;

declare module '*.mp4' {
  const url: string;
  export default url;
}

declare module '*.vtt' {
  const contents: string;
  export default contents;
}

// FluidEQ's agent skills, as the text a prompt for another AI carries.
declare module '*.md' {
  const contents: string;
  export default contents;
}

declare module '*.svg' {
  const content: string;
  export default content;
}

declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.jpg' {
  const content: string;
  export default content;
}

declare module '*.webp' {
  const content: string;
  export default content;
}

declare module '*.scss' {
  const content: Styles;
  export default content;
}

declare module '*.sass' {
  const content: Styles;
  export default content;
}

declare module '*.css' {
  const content: Styles;
  export default content;
}

// A world's fonts: a data URL in the worker build, a file's URL elsewhere.
declare module '*.woff2' {
  const url: string;
  export default url;
}

declare module '*.ttf' {
  const url: string;
  export default url;
}

declare module '*.worklet' {
  const url: string;
  export default url;
}

declare module '*.json?url' {
  const url: string;
  export default url;
}

declare module '*.bin?url' {
  const url: string;
  export default url;
}

declare module '*.wasm?url' {
  const url: string;
  export default url;
}

declare module '@fluideq/whisper-wasm' {
  const url: string;
  export default url;
}
