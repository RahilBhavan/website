// Public, local calculations and retained selections. No dashboard API or credentials.
type Option = { value: string; label: string };
type Control =
  | { kind: 'select'; name: string; label: string; options: Option[] }
  | { kind: 'number'; name: string; label: string; initial: number; min: number; max: number; step: number };
type Inputs = Record<string, string>;
export type Result = [label: string, value: string, plotValue?: number][];
export type Demo = { controls: Control[]; note: string; chart: string; calculate: (inputs: Inputs) => Result };

export const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
export const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const percent = (value: number) => value.toFixed(2) + '%';

export function select(name: string, label: string, ...options: [string, string][]): Control {
  return { kind: 'select', name, label, options: options.map(([value, label]) => ({value, label})) };
}

export function input(name: string, label: string, initial: number, min: number, max: number, step: number): Control {
  return { kind: 'number', name, label, initial, min, max, step };
}

export function paymentFactor(annualPercent: number, months: number): number {
  const monthly = annualPercent / 1200;
  return monthly === 0 ? 1 / months : monthly / -Math.expm1(-months * Math.log1p(monthly));
}
