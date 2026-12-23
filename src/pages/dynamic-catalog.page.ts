import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * DynamicCatalogPage — burger menu-র নতুন "Dynamic Catalog" feature।
 * এর তিনটি আলাদা page আছে, প্রতিটিতে product অন্যভাবে load হয়:
 *
 *   • Lazy Load — scroll করলে নতুন card আসতে থাকে (infinite scroll)
 *   • Spinner   — spinner দেখিয়ে পরে ছয়টি card একসাথে আসে
 *   • Slider    — carousel, একবারে একটি card আর ছয়টি dot
 *
 * তিনটিতেই card-এর class একই: .dynamic_catalog_card
 * (inventory page-এর .inventory_item এখানে নেই — DOM সম্পূর্ণ আলাদা)
 */
export class DynamicCatalogPage extends BasePage {
  readonly cards: Locator;
  readonly cardNames: Locator;
  readonly cardPrices: Locator;
  readonly placeholders: Locator;
  readonly sliderContainer: Locator;
  readonly sliderDots: Locator;
  readonly activeSliderDot: Locator;

  constructor(page: Page) {
    super(page);

    this.cards = page.locator('.dynamic_catalog_card');
    this.cardNames = page.locator('.dynamic_catalog_card_name');
    this.cardPrices = page.locator('.dynamic_catalog_card_price');
    // Lazy load-এ এখনো load হয়নি এমন card-এর জায়গায় placeholder বসে
    this.placeholders = page.locator('.dynamic_catalog_card_placeholder');
    this.sliderContainer = page.locator('.dynamic_catalog_slider_container');
    this.sliderDots = page.locator('.dynamic_catalog_slider_dot');
    this.activeSliderDot = page.locator('.dynamic_catalog_slider_dot.active');
  }

  /** URL আর title দুটোই মিলিয়ে নিশ্চিত করে ঠিক catalog page-এ আছি। */
  async expectLoaded(slug: 'lazy-load' | 'spinner' | 'slider', title: string): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(`dynamic-catalog-${slug}\\.html`));
    await expect(this.pageTitle).toHaveText(title);
  }

  /** বর্তমানে render হওয়া card-এর সংখ্যা। */
  async cardCount(): Promise<number> {
    return this.cards.count();
  }

  /**
   * Page-এর নিচে scroll করে lazy load trigger করে।
   * প্রতি scroll-এর পর একটু সময় দেওয়া হয়, কারণ নতুন card
   * network response আসার পরেই render হয়।
   */
  async scrollToLoadMore(times = 5): Promise<void> {
    for (let i = 0; i < times; i++) {
      await this.page.mouse.wheel(0, 2500);
      await this.page.waitForTimeout(800);
    }
  }

  /** Slider-এর নির্দিষ্ট dot-এ click করে ওই slide-এ যায় (index 0 থেকে শুরু)। */
  async goToSlide(index: number): Promise<void> {
    await this.sliderDots.nth(index).click();
  }

  /** একটি dot কোন product দেখাবে — aria-label থেকে নাম বের করে আনে। */
  async productNameOfDot(index: number): Promise<string> {
    const label = await this.sliderDots.nth(index).getAttribute('aria-label');
    // aria-label-এর format: "Show Sauce Labs Backpack"
    return (label ?? '').replace(/^Show\s+/, '').trim();
  }

  /** Slider-এ এখন যে product-টি দেখা যাচ্ছে তার নাম। */
  async currentSlideName(): Promise<string> {
    return (await this.cardNames.first().innerText()).trim();
  }
}
