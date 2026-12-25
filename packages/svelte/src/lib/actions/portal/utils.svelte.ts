export function hideOnSSR(): { value: boolean } {
  const isSSR = typeof window === 'undefined';
  let hide = $state(isSSR);
  if (isSSR) {
    const destroyEffect = $effect.root(() => {
      $effect(() => {
        hide = false;
        destroyEffect?.();
      });
    });
  }

  return {
    get value() {
      return hide;
    },
  };
}
