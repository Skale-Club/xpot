import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Router } from 'wouter';
import { I18nProvider } from '@/i18n';
import ShopScreen from '@/pages/tags/ShopScreen';
import type { Wholesale } from '@/pages/tags/WholesaleCard';
import { toShopProducts } from '../shared/tagShowcase';
import { WHOLESALE_OPEN_PATH } from '../shared/wholesale';

const catalog = toShopProducts({
  currency_code: 'usd',
  products: [{
    id: 'sample-catalog-product', title: 'Small QR Plate', handle: 'small-qr-plate',
    thumbnail: 'https://images.example.test/plate.png',
    variants: [{ id: 'variant-black', sku: 'PLATE-GOOGLE-SMALL-BLACK', wholesale_price: 8.5, retail_price: 14.99 }],
  }],
});

const partner: Wholesale = { code: null, url: null, partner: 'Demo supply company' };
const activeStore: Wholesale = { code: 'SAMPLE-CODE', url: WHOLESALE_OPEN_PATH };

function renderShop(reviewCatalogMode: boolean, wholesale: Wholesale) {
  const client = new QueryClient();
  client.setQueryData(['/api/xpot/me'], {
    reviewCatalogMode, user: { id: 'test-user', isAdmin: false }, rep: { id: 1, role: 'rep' }, organizations: [], activeVisit: null,
  });
  client.setQueryData(['/api/xpot/wholesale'], wholesale);
  client.setQueryData(['/api/xpot/tags/shop-catalog'], { status: 'ok', ...catalog });
  client.setQueryData(['/api/xpot/tags/showcase', 'en'], [{
    id: 'published-kit', kind: 'kit', title: 'Two-piece sample kit', description: 'An NFC stand and a QR plate.',
    includes: ['One NFC stand', 'One QR plate'], imageUrl: null, referencePriceCents: 1599, currency: 'USD',
    items: [{ sku: 'STAND-LARGE', quantity: 1 }], url: `${WHOLESALE_OPEN_PATH}?product=sample-kit`,
  }]);
  try {
    return renderToStaticMarkup(createElement(QueryClientProvider, { client },
      createElement(I18nProvider, null,
        createElement(Router, { ssrPath: '/tags/shop' }, createElement(ShopScreen)))));
  } finally {
    client.clear();
  }
}

describe('Tags catalog in Play review', () => {
  beforeEach(() => vi.stubGlobal('React', React));
  afterEach(() => vi.unstubAllGlobals());

  it.each([partner, activeStore])('shows previews with no purchase actions even with cached wholesale data', (wholesale) => {
    const html = renderShop(true, wholesale);
    expect(html).toContain('Sample pieces are already available in Pieces.');
    expect(html).toContain('Physical purchases are unavailable in this account.');
    expect(html).toContain('Small QR Plate');
    expect(html).toContain('https://images.example.test/plate.png');
    expect(html).toContain('Two-piece sample kit');
    expect(html).toContain('One NFC stand');
    for (const value of ['data-testid="shop-add"', 'data-testid="shop-open"', 'data-testid="wholesale-card"', 'data-testid="shop-quantity"', WHOLESALE_OPEN_PATH, 'Add to cart', 'SAMPLE-CODE']) {
      expect(html).not.toContain(value);
    }
  });

  it('keeps the existing partner screen and ordinary purchase actions', () => {
    const partnerHtml = renderShop(false, partner);
    expect(partnerHtml).toContain('data-testid="wholesale-partner"');
    expect(partnerHtml).not.toContain('Small QR Plate');

    const storeHtml = renderShop(false, activeStore);
    expect(storeHtml).toContain('data-testid="shop-add"');
    expect(storeHtml).toContain('data-testid="shop-open"');
    expect(storeHtml).toContain('data-testid="wholesale-card"');
    expect(storeHtml).toContain(WHOLESALE_OPEN_PATH);
    expect(storeHtml).not.toContain('Physical purchases are unavailable in this account.');
  });
});
