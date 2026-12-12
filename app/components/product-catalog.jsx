"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { photoUrl } from "../lib/categories";
import { productAvailability, productDetails, productPrice } from "../lib/products";
import { productMessage } from "../lib/whatsapp";
import { WhatsAppLink } from "./whatsapp-link";

function ProductDescription({ value }) {
  if (!value?.trim()) return null;

  return (
    <div className="description product-description">
      {value.split(/\r\n?|\n/).map((line, index) => {
        const parts = /^([\p{L}][\p{L} .()/-]{0,32}:)(.*)$/u.exec(line);
        return (
          <Fragment key={index}>
            {index > 0 && "\n"}
            {parts ? <><strong>{parts[1]}</strong>{parts[2]}</> : line}
          </Fragment>
        );
      })}
    </div>
  );
}

export function ProductCatalog({ products, number }) {
  const [selected, selectProduct] = useState(null);
  const dialogRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    if (selected && !dialogRef.current.open) dialogRef.current.showModal();
  }, [selected]);

  function closeProduct() {
    selectProduct(null);
    openerRef.current?.focus();
  }

  const details = selected ? productDetails(selected) : [];

  return (
    <>
      <div className="grid">
        {products.map((product) => (
          <article className="category catalog-product" key={product.id}>
            <button
              type="button"
              className="product-image-button"
              aria-label={`Ver detalles de ${product.name}`}
              aria-haspopup="dialog"
              onClick={(event) => {
                openerRef.current = event.currentTarget;
                selectProduct(product);
              }}
            >
              <img className="product-photo" src={photoUrl(product.image_path)} alt="" loading="lazy" />
              <span aria-hidden="true">Ver detalles</span>
            </button>
            <div className="category-copy">
              <h3>{product.name}</h3>
              <p className="product-facts">
                <strong>{productPrice(product.price_amount) ?? "Consultar precio"}</strong>
                <span>{productAvailability(product.stock_quantity)}</span>
              </p>
            </div>
          </article>
        ))}
      </div>

      <dialog
        className="product-dialog"
        ref={dialogRef}
        aria-labelledby="product-dialog-title"
        onClose={closeProduct}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      >
        {selected && (
          <div className="product-dialog-layout">
            <button className="product-dialog-close" type="button" aria-label="Cerrar detalles" onClick={() => dialogRef.current.close()}>
              <span aria-hidden="true">×</span>
            </button>
            <img className="product-dialog-photo" src={photoUrl(selected.image_path)} alt={selected.name} />
            <div className="product-dialog-copy">
              <h2 id="product-dialog-title">{selected.name}</h2>
              <p className="product-facts">
                <strong>{productPrice(selected.price_amount) ?? "Consultar precio"}</strong>
                <span>{productAvailability(selected.stock_quantity)}</span>
              </p>
              {details.length > 0 && (
                <dl className="product-attributes">
                  {details.map(({ key, label, value }) => (
                    <div key={key}><dt>{label}</dt><dd>{value}</dd></div>
                  ))}
                </dl>
              )}
              <ProductDescription value={selected.description} />
              <WhatsAppLink number={number} message={productMessage(selected)} label="Solicitar por WhatsApp" />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
