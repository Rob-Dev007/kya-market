const integer = new Intl.NumberFormat("en-US");

export const formatNumber = (value: number): string => integer.format(value);
