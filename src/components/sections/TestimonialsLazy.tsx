"use client";

import dynamic from "next/dynamic";

/**
 * Point d'entrée client asynchrone : Framer Motion (drag, ressorts) n'est téléchargé
 * que lorsque la section est réellement rendue, c'est-à-dire s'il existe des avis publiés.
 */
export const TestimonialsLazy = dynamic(() => import("./Testimonials").then((m) => m.Testimonials));
