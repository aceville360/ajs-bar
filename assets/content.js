/*
 * AJ'S BAR by Julius Atukunda — editable site content
 * ------------------------------------------------------------
 * Real menu and photography supplied for the AJ's Bar build.
 * Swap any image by updating its path + alt text below.
 */
window.JA_CONFIG = {
  brandName: "AJ's Bar",
  whatsappNumber: "256779858462",
  phoneDisplay: "+256 779 858 462",

  // The bundled Node server writes on-site quote requests to leads/quotes.jsonl.
  // On static hosting this can point at a form function; otherwise the form
  // falls back to a ready-to-send WhatsApp message.
  quoteEndpoint: "api/quote",

  // Add a full profile URL to activate the footer link. Blank = "handle to add" placeholder.
  socials: {
    instagram: "",
    tiktok: ""
  },

  // Official AJ's Bar artwork extracted from the supplied "logo ajs bar.pdf".
  // "mark" is the neon glass emblem for the header; "full" is used in the footer.
  logo: {
    mark: "assets/images/ajs-mark.png",
    full: "assets/images/ajs-logo-full.png",
    alt: "AJ's Bar — Lifestyle Drinks"
  },

  // ↓ Image slots used across the page. Replace src and alt as new event
  // photography arrives; filenames do not need to keep the PHOTO_xx pattern.
  photoSlots: {
    PHOTO_01: {
      src: "assets/images/PHOTO_01.jpg",
      alt: "A vivid green cocktail in a stemmed glass on a dark bar counter"
    },
    PHOTO_02: {
      src: "assets/images/PHOTO_02.jpg",
      alt: "White wedding mobile bar with arched bottle displays and flowers, personalised for Stejan Weds Faith"
    },
    PHOTO_03: {
      src: "assets/images/PHOTO_03.jpg",
      alt: "Blue and orange layered cocktail with an orange slice at the bar"
    },
    PHOTO_04: {
      src: "assets/images/PHOTO_04.jpg",
      alt: "White panelled mobile bar under a tree for a Maddy at 70 birthday celebration"
    },
    PHOTO_05: {
      src: "assets/images/PHOTO_05.jpg",
      alt: "White multi-shelf mobile bar stocked with bottles and glassware at an outdoor event"
    },
    PHOTO_06: {
      src: "assets/images/PHOTO_06.jpg",
      alt: "White mobile back bar styled with eucalyptus, flowers and rows of bottles"
    },
    PHOTO_07: {
      src: "assets/images/PHOTO_07.jpg",
      alt: "Bartender in a patterned shirt preparing drinks behind a white garden bar with bottles, limes and greenery"
    },
    PHOTO_08: {
      src: "assets/images/PHOTO_08.jpg",
      alt: "Bartender preparing drinks at a compact garden bar station"
    },
    PHOTO_09: {
      src: "assets/images/PHOTO_09.jpg",
      alt: "Wide white paneled mobile bar with two named service counters for the Maddy at 70 celebration"
    },
    PHOTO_10: {
      src: "assets/images/PHOTO_10.jpg",
      alt: "AJ's Bar Cocktail Menu card with signature and zero-proof drinks"
    },
    PHOTO_11: {
      src: "assets/images/PHOTO_11.jpg",
      alt: "Julius Atukunda preparing drinks behind the white AJ's Bar counter"
    },
    PHOTO_12: {
      src: "assets/images/PHOTO_12.jpg",
      alt: "A red cocktail with a strawberry garnish beside a bottle on a bar"
    }
  }
};
