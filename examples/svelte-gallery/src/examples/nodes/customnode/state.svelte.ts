function createCustomNodeBgState() {
  let color = $state('#1a192b');
  return {
    get color() {
      return color;
    },
    set color(value: string) {
      color = value;
    },
  };
}

export const customNodeBg = createCustomNodeBgState();
