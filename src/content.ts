import type { ImageName } from "./images"

/* ------------------------------------------------------------------
   FORM_ENDPOINT    Our own function in api/enquiry.ts. Its email settings are
                    environment variables: see .env.example.
   WHATSAPP_NUMBER  Digits only with country code, e.g. "911234567890".
                    WhatsApp links are hidden if this is empty.
------------------------------------------------------------------- */
export const BRAND = "Standard Experience Company"
/** The robot's name */
export const ROBOT = "Naman"
export const FORM_ENDPOINT = "/api/enquiry"
export const WHATSAPP_NUMBER = "917208396725"

export const NAV = [
  { id: "experience", label: "The Experience" },
  { id: "photo-booth", label: "Photo Booth" },
  { id: "greeting", label: "Guest Greeting" },
  { id: "occasions", label: "Occasions" },
  { id: "how", label: "How It Works" },
]

/** The five beats of the pinned photo booth scene. `pos` and `phonePos` are the photo's focal point on wide and narrow screens. The last one shows the photos on a phone. */
export const BOOTH: { text: string; image: ImageName; alt: string; pos: string; phonePos: string }[] = [
  { text: "A real humanoid robot becomes the centrepiece of your photo booth", image: "couple", alt: "A couple in formal Indian wear laugh with a waving humanoid robot between them", pos: "60% 50%", phonePos: "77% 50%" },
  { text: `Guests can pose alongside ${ROBOT}`, image: "friends", alt: "Three friends in black tie fold their arms to match the robot's pose", pos: "10% 50%", phonePos: "73% 50%" },
  { text: `${ROBOT} performs programmed gestures and poses`, image: "highfive", alt: "A guest in a silver gown high-fives the robot", pos: "70% 50%", phonePos: "92% 50%" },
  { text: "Professional photography captures the interaction", image: "hero", alt: "Wedding guests laugh around the robot under chandeliers", pos: "0% 50%", phonePos: "58% 50%" },
  { text: "Guests receive their photographs digitally", image: "couple", alt: "", pos: "60% 50%", phonePos: "77% 50%" },
]

export const GREETING = [
  "Welcomes guests as they arrive",
  "Delivers personalised welcome messages",
  "Interacts with guests",
  "Helps direct attendees around the venue where configured",
  "Encourages guests to visit the photo booth",
]

/** `type` is the event type the form selects when someone clicks the panel. */
export const OCCASIONS: { title: string; text: string; type: string; image: ImageName; alt: string; pos: string }[] = [
  { title: "Weddings", text: "Give guests something unexpected to talk about and remember.", type: "Wedding", image: "wedding", alt: "Wedding guests laughing beside the robot", pos: "35% 30%" },
  { title: "Corporate Events", text: "Make your next annual celebration, conference or company event more engaging.", type: "Corporate event", image: "corporate", alt: "Colleagues in black tie posing with the robot, arms folded", pos: "20% 30%" },
  { title: "Brand Activations", text: "Create a unique attraction that draws people towards your brand.", type: "Brand activation", image: "brand", alt: "The robot raising its hand for a high five", pos: "30% 0%" },
  { title: "Product Launches & Exhibitions", text: "Make your presence stand out and give visitors an interactive experience.", type: "Product launch or exhibition", image: "launch", alt: "The robot gesturing visitors in at an entrance", pos: "52% 30%" },
]

export const EVENT_TYPES = [...OCCASIONS.map((o) => o.type), "Private event", "Something else"]

export const STEPS = [
  "Tell us about your event.",
  "We customise the experience and set everything up at your venue.",
  `Your guests meet ${ROBOT}, take photographs and enjoy the experience.`,
]
