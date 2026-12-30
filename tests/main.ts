import { mount } from 'svelte';
import Example from './Example.svelte';

import Async from './Async.svelte';
import Settings from './Settings.svelte';
mount(
  window.location.search === '?settings'
    ? Settings
    : window.location.search === '?async'
      ? Async
      : Example,
  {
    target: document.querySelector('main')!,
  },
);
