import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from './i18n.service';

/** {{ 'nav.shop' | t }} — impure so it updates instantly when the language changes. */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  transform(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}

/** {{ product | pick: 'name' }} → nameEn / nameAr depending on the language. */
@Pipe({ name: 'pick', pure: false })
export class PickPipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  transform(obj: object | null | undefined, field: string): string {
    return obj ? this.i18n.pick(obj, field) : '';
  }
}

/** {{ 650 | money }} → "EGP 650" / "٦٥٠ ج.م" */
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  transform(amount: number | null | undefined, currency = 'EGP'): string {
    return this.i18n.formatMoney(amount ?? 0, currency);
  }
}

export const SHARED_PIPES = [TranslatePipe, PickPipe, MoneyPipe] as const;
