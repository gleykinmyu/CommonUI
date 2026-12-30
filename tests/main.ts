import { mount } from 'svelte';
import Example from './Example.svelte';

import Async from './Async.svelte';
mount(window.location.search === '?async' ? Async : Example, {
  target: document.querySelector('main')!,
});
