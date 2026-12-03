"use client";

import React from "react";
import Zoom, { Controlled, type UncontrolledProps, type ControlledProps } from "react-medium-image-zoom";

export interface ImageZoomProps extends UncontrolledProps {
  children: React.ReactNode;
}

/**
 * Componente de zoom tipo Medium para inspección visual de imágenes de alta resolución.
 * Ideal para apreciar con detalle la conformación y el pelaje de cada ejemplar.
 */
export function ImageZoom({
  children,
  zoomMargin = 20,
  a11yNameButtonZoom = "Ampliar imagen para inspeccionar finura y textura",
  a11yNameButtonUnzoom = "Cerrar ampliación de imagen",
  ...props
}: ImageZoomProps) {
  return (
    <Zoom
      zoomMargin={zoomMargin}
      a11yNameButtonZoom={a11yNameButtonZoom}
      a11yNameButtonUnzoom={a11yNameButtonUnzoom}
      {...props}
    >
      {children}
    </Zoom>
  );
}

export { Controlled as ControlledImageZoom };
export type { ControlledProps as ControlledImageZoomProps };
export default ImageZoom;
