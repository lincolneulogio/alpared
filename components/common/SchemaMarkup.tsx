'use client';

import { useEffect } from 'react';

export interface ProductSchemaData {
  name: string;
  description: string;
  image: string[];
  sku?: string;
  priceValue: number;
  priceCurrency?: string;
  availability: 'InStock' | 'OutOfStock' | 'PreOrder';
  brand?: string;
  url?: string;
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
  };
  seller?: {
    name: string;
  };
}

export interface OrganizationSchemaData {
  name: string;
  url: string;
  logo?: string;
  description?: string;
  address?: {
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
  };
  contactPoint?: {
    telephone?: string;
    email?: string;
  };
  sameAs?: string[];
}

export interface LocalBusinessSchemaData {
  name: string;
  description?: string;
  telephone?: string;
  email?: string;
  address: {
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
  };
  openingHoursSpecification?: Array<{
    dayOfWeek: string;
    opens: string;
    closes: string;
  }>;
  image?: string;
  url?: string;
}

/** Objeto JSON-LD serializable que se inyecta en la página. */
type JsonLdObject = Record<string, unknown>;

interface SchemaMarkupProps {
  product?: ProductSchemaData;
  organization?: OrganizationSchemaData;
  localBusiness?: LocalBusinessSchemaData;
}

function buildProductSchema(data: ProductSchemaData) {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: data.name,
    description: data.description,
    image: data.image,
  };

  if (data.sku) {
    schema.sku = data.sku;
  }

  const offers: JsonLdObject = {
    '@type': 'Offer',
    priceCurrency: data.priceCurrency || 'PEN',
    price: data.priceValue.toFixed(2),
    availability: `https://schema.org/${data.availability}`,
    seller: {
      '@type': 'Organization',
      name: data.seller?.name ?? (data.brand || 'AlpaRed'),
    },
  };
  if (data.url) {
    offers.url = data.url;
  }
  schema.offers = offers;

  if (data.brand) {
    schema.brand = {
      '@type': 'Brand',
      name: data.brand,
    };
  }

  if (data.aggregateRating) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: data.aggregateRating.ratingValue.toFixed(1),
      reviewCount: data.aggregateRating.reviewCount,
    };
  }

  return schema;
}

function buildOrganizationSchema(data: OrganizationSchemaData) {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: data.name,
    url: data.url,
  };

  if (data.logo) {
    schema.logo = data.logo;
  }

  if (data.description) {
    schema.description = data.description;
  }

  if (data.address) {
    schema.address = {
      '@type': 'PostalAddress',
      ...data.address,
    };
  }

  if (data.contactPoint) {
    schema.contactPoint = {
      '@type': 'ContactPoint',
      ...data.contactPoint,
    };
  }

  if (data.sameAs && data.sameAs.length > 0) {
    schema.sameAs = data.sameAs;
  }

  return schema;
}

function buildLocalBusinessSchema(data: LocalBusinessSchemaData) {
  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: data.name,
    address: {
      '@type': 'PostalAddress',
      ...data.address,
    },
  };

  if (data.description) {
    schema.description = data.description;
  }

  if (data.telephone) {
    schema.telephone = data.telephone;
  }

  if (data.email) {
    schema.email = data.email;
  }

  if (data.url) {
    schema.url = data.url;
  }

  if (data.image) {
    schema.image = data.image;
  }

  if (data.openingHoursSpecification && data.openingHoursSpecification.length > 0) {
    schema.openingHoursSpecification = data.openingHoursSpecification.map((hours) => ({
      '@type': 'OpeningHoursSpecification',
      ...hours,
    }));
  }

  return schema;
}

export function SchemaMarkup({ product, organization, localBusiness }: SchemaMarkupProps) {
  useEffect(() => {
    const schemas = [];

    if (product) {
      schemas.push(buildProductSchema(product));
    }

    if (organization) {
      schemas.push(buildOrganizationSchema(organization));
    }

    if (localBusiness) {
      schemas.push(buildLocalBusinessSchema(localBusiness));
    }

    if (schemas.length === 0) {
      return;
    }

    const schemaScript = document.createElement('script');
    schemaScript.type = 'application/ld+json';

    if (schemas.length === 1) {
      schemaScript.textContent = JSON.stringify(schemas[0]);
    } else {
      schemaScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': schemas,
      });
    }

    document.head.appendChild(schemaScript);

    return () => {
      if (schemaScript.parentNode) {
        schemaScript.parentNode.removeChild(schemaScript);
      }
    };
  }, [product, organization, localBusiness]);

  return null;
}

export function SchemaMarkupScript({ product, organization, localBusiness }: SchemaMarkupProps) {
  const schemas = [];

  if (product) {
    schemas.push(buildProductSchema(product));
  }

  if (organization) {
    schemas.push(buildOrganizationSchema(organization));
  }

  if (localBusiness) {
    schemas.push(buildLocalBusinessSchema(localBusiness));
  }

  if (schemas.length === 0) {
    return null;
  }

  const jsonLd =
    schemas.length === 1
      ? schemas[0]
      : {
          '@context': 'https://schema.org',
          '@graph': schemas,
        };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      suppressHydrationWarning
    />
  );
}
