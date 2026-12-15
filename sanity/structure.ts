import type { StructureResolver } from 'sanity/structure'

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title('BeJeweled')
    .items([
      S.documentTypeListItem('product').title('Products'),
      S.listItem()
        .title('Low stock (2 or fewer)')
        .child(
          S.documentList()
            .title('Low stock')
            .filter(
              '_type == "product" && (select(count(sizes) > 0 => math::sum(sizes[].stock), coalesce(stock, 0)) <= 2)',
            )
            .apiVersion('2024-01-01'),
        ),
      S.divider(),
      S.listItem()
        .title('Orders to pack')
        .child(
          S.documentList()
            .title('Confirmed, not shipped')
            .filter('_type == "order" && status in ["confirmed", "needs_attention"]')
            .defaultOrdering([{ field: 'createdAt', direction: 'desc' }]),
        ),
      S.listItem()
        .title('Shipped (in transit)')
        .child(
          S.documentList()
            .title('Shipped')
            .filter('_type == "order" && status == "shipped"')
            .defaultOrdering([{ field: 'createdAt', direction: 'desc' }]),
        ),
      S.listItem()
        .title('All orders')
        .child(
          S.documentList()
            .title('All orders')
            .filter('_type == "order"')
            .defaultOrdering([{ field: 'createdAt', direction: 'desc' }]),
        ),
      S.divider(),
      S.listItem()
        .title('Reviews to approve')
        .child(S.documentList().title('Awaiting approval').filter('_type == "review" && approved != true')),
      S.documentTypeListItem('review').title('All reviews'),
      S.documentTypeListItem('coupon').title('Coupons'),
      S.documentTypeListItem('stockAlert').title('Back-in-stock requests'),
      S.documentTypeListItem('customer').title('Customer accounts'),
      S.divider(),
      S.documentTypeListItem('banner').title('Home page banners'),
      S.documentTypeListItem('announcement').title('Announcement bar'),
      S.listItem()
        .title('Store settings')
        .id('siteSettings')
        .child(S.document().schemaType('siteSettings').documentId('siteSettings').title('Store settings')),
    ])
