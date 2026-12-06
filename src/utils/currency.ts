export type CurrencyCode = 'BND' | 'IDR' | 'MYR';

export const convertAmount = (amountBND: number, currency: CurrencyCode = 'BND'): number => {
  if (currency === 'IDR') {
    return Math.round(amountBND * 12000);
  }
  if (currency === 'MYR') {
    return Math.round(amountBND * 3.3);
  }
  return amountBND;
};

export const formatPrice = (amountBND: number, currency: CurrencyCode = 'BND'): string => {
  const converted = convertAmount(amountBND, currency);
  if (currency === 'IDR') {
    return `Rp ${converted.toLocaleString('id-ID')}`;
  }
  if (currency === 'MYR') {
    return `RM ${converted.toLocaleString('en-MY')}`;
  }
  return `BND ${converted}`;
};
