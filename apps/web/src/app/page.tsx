"use client";

import { useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";

type BookingMode = "stays" | "scooties" | "cars";

interface StayItem {
  id: string;
  city: "goa" | "coorg" | "manali" | "udaipur";
  title: string;
  location: string;
  rating: string;
  price: string;
  badgeIcon: "two_wheeler" | "directions_car";
  badgeText: string;
  image: string;
  imageAlt: string;
}

interface MustVisitItem {
  id: string;
  city: "goa" | "jaipur" | "coorg";
  title: string;
  subtitle: string;
  tag: string;
  tagColorClass: string;
  image: string;
  imageAlt: string;
}

interface DiningItem {
  id: string;
  city: "goa" | "udaipur" | "jaipur";
  title: string;
  subtitle: string;
  tag: string;
  tagColorClass: string;
  image: string;
  imageAlt: string;
  balanceText?: boolean;
}

interface ExperienceItem {
  id: string;
  city: "goa" | "coorg" | "udaipur";
  title: string;
  description: string;
  badge: string;
  badgeClass: string;
  icon: string;
  iconColorClass: string;
  price: string;
  unit: string;
}

const DESTINATIONS = [
  {
    city: "goa" as const,
    name: "Goa",
    tagline: "Beaches · Cafés · Villas",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrBLLGFVw0d5mcoOTPJFeM0mPWqEvTGc6AxFPhLUCYcmuUwcY4Z1uQxw_2BkN5BqHjXramXpiRjmpSJMy3YBz-4oNMCwkUgk8o-DEF2w6aN0fPGfnioZgxg03vKq5VJ6iSoVBQanbhcyzh3y2VWf2UOov4FCXq6h6LY269L18AxHsty8tkBaHQwwHpTG3a83QJDYVLQ-Xd1nhxUWthnLKMKiGW3XQqAstBveMxxC5c2aDzB1XVKntQ8aM2w",
    alt: "Sunlit palms and coast in Goa",
  },
  {
    city: "manali" as const,
    name: "Manali",
    tagline: "Peaks · Trails · Chalets",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrBFVd4ZEwNe_lhLo1QlXzc8bxDTQKuMSjbHB1VKCPHti7fqHg0UrT2v8IAUm49Ua5R84-v1D_hVnamYSMYMcsoMSOk1qBTpGuZeYz79ATWjFH77DnngaPLXg8PkNk7pbFYaCktqYVkozkzGFy0x8EPkc9U5FkqBtzNYpa28RfLo5YXtx4dGBmBpdOUZkNc09wKp2Ut9ToJCoSDkXWYcURBk1lyqUUcRc_LqIMwDuqoxe53liJCxZOXQ8guv9w",
    alt: "Pine forest and mountain chalets in Manali",
  },
  {
    city: "jaipur" as const,
    name: "Jaipur",
    tagline: "Forts · Bazaars · Havelis",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDf3LwN_XDAnf18bFHnol8CcdZbZ_Uo2NiGxsWQvfWABIqoqEBc24BDUMcyyXyMxahhq5Fs81BmciDmzr0foFyp2f7XUhmKUr2aJB4dpnG2njogasL__cLQYmZJRbx5DD01dFOhG5GmQ_NYFlc23L33JQRKX1KXC0Z2ALmdf_OSecAX5-eMVe2PbIfJUlGdWBKXAl-5nRQL-3hgerxYz5FbEiKabJrLYZ8Z2pKHfgYAb9t9BBD7x6UiPUsURg",
    alt: "Warm sandstone palace arches in Jaipur",
  },
  {
    city: "udaipur" as const,
    name: "Udaipur",
    tagline: "Lakes · Palaces · Rooftops",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDMteOCqQOmeVnPA7tPtkqe8gs3GMuIYcvQ9hCm20juWur5INrC5iDvHQV1io-ajL65i-diKSjqOvEm64Ax1ujBY93jj7yRnx0XbYyzyc3no_FGlnnvY4M52wQoEzGwDXKYcwmNAPtQWzN2RlE2bwiPi1GJHatJEEM-pbr_kf4ogaLT_FubAnYho33MvKLm9_tHU-4GYuz40cXOPb_CPY2Q-Ehi4aA3gzR2iw6i0ZqVmpxPQ-me1ROnotWtU9o",
    alt: "Lakeside sandstone haveli in Udaipur",
  },
  {
    city: "coorg" as const,
    name: "Coorg",
    tagline: "Estates · Falls · Cabins",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDtolk3Bzi917OFnkoGS7O5hC1erBi55YR-2erKuApWpco1ZehgRolNRaAhehf8yj6NlL26sB07LkziIZmiyDKrqnF9LISSbtEp0Dlj5I35zHT7nDTpNHzvSvfdknRaUHNv2MFbSLy54CBtSLF_1OFRJuOavN_9pkX29OpbiPhCkrDd_GOPOO7L41_1Ph8ECcehYIyhKPOxB4YhBe0bBIFvG4Hp9cZgPPSdN7uBN4FfwOSb-f83Uq3ffRg",
    alt: "Misty coffee estate cabin in Coorg",
  },
];

const STAYS: StayItem[] = [
  {
    id: "laterite-garden-villa",
    city: "goa",
    title: "Laterite Garden Villa",
    location: "Assagao, North Goa",
    rating: "4.94",
    price: "₹4,200",
    badgeIcon: "two_wheeler",
    badgeText: "12 scooties · 500m",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG",
    imageAlt: "Sunlit laterite stone villa in North Goa",
  },
  {
    id: "mistwood-estate-cabin",
    city: "coorg",
    title: "Mistwood Estate Cabin",
    location: "Madikeri, Coorg",
    rating: "4.88",
    price: "₹5,600",
    badgeIcon: "directions_car",
    badgeText: "6 cars · 800m",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDtolk3Bzi917OFnkoGS7O5hC1erBi55YR-2erKuApWpco1ZehgRolNRaAhehf8yj6NlL26sB07LkziIZmiyDKrqnF9LISSbtEp0Dlj5I35zHT7nDTpNHzvSvfdknRaUHNv2MFbSLy54CBtSLF_1OFRJuOavN_9pkX29OpbiPhCkrDd_GOPOO7L41_1Ph8ECcehYIyhKPOxB4YhBe0bBIFvG4Hp9cZgPPSdN7uBN4FfwOSb-f83Uq3ffRg",
    imageAlt: "Timber hillside cabin in Coorg coffee plantation",
  },
  {
    id: "deodar-ridge-chalet",
    city: "manali",
    title: "Deodar Ridge Chalet",
    location: "Old Manali, Himachal",
    rating: "4.91",
    price: "₹3,850",
    badgeIcon: "two_wheeler",
    badgeText: "9 scooties · 400m",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrBFVd4ZEwNe_lhLo1QlXzc8bxDTQKuMSjbHB1VKCPHti7fqHg0UrT2v8IAUm49Ua5R84-v1D_hVnamYSMYMcsoMSOk1qBTpGuZeYz79ATWjFH77DnngaPLXg8PkNk7pbFYaCktqYVkozkzGFy0x8EPkc9U5FkqBtzNYpa28RfLo5YXtx4dGBmBpdOUZkNc09wKp2Ut9ToJCoSDkXWYcURBk1lyqUUcRc_LqIMwDuqoxe53liJCxZOXQ8guv9w",
    imageAlt: "Cedar mountain chalet in Old Manali",
  },
  {
    id: "surya-courtyard-haveli",
    city: "udaipur",
    title: "Surya Courtyard Haveli",
    location: "Pichola, Udaipur",
    rating: "4.96",
    price: "₹4,900",
    badgeIcon: "two_wheeler",
    badgeText: "14 scooties · 300m",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDMteOCqQOmeVnPA7tPtkqe8gs3GMuIYcvQ9hCm20juWur5INrC5iDvHQV1io-ajL65i-diKSjqOvEm64Ax1ujBY93jj7yRnx0XbYyzyc3no_FGlnnvY4M52wQoEzGwDXKYcwmNAPtQWzN2RlE2bwiPi1GJHatJEEM-pbr_kf4ogaLT_FubAnYho33MvKLm9_tHU-4GYuz40cXOPb_CPY2Q-Ehi4aA3gzR2iw6i0ZqVmpxPQ-me1ROnotWtU9o",
    imageAlt: "Sunlit sandstone courtyard haveli in Udaipur",
  },
];

const MUST_VISIT: MustVisitItem[] = [
  {
    id: "dudhsagar-falls",
    city: "goa",
    title: "Dudhsagar Falls",
    subtitle: "Mollem, Goa · Morning jeep trail",
    tag: "Waterfall",
    tagColorClass: "text-light-secondary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrBUO0WUs-I5lHS7h7worWhpB92DBKbaoKlas1vSdY92O_XJTnqPj2zWuk1bf4dcWSEbG1XwIAckdLTFjnI6ZTYSkF3sQ8BCKQO9JVVDJN9G2Emonf5bHzJ4NvDnwO2TSqZ6Dtcda6Yvc4IigZwbcxkqGVujMqHPTUzdzp3f9Q__1XKVXYLKO2EoqLf7jxpdolR30g1FFRSUHbqud3LR5P0zNu697KDnorDpeJQ2VeEfrbkqjTcFMu0PBAglNJo5",
    imageAlt: "Dudhsagar Falls in Goa",
  },
  {
    id: "nahargarh-sunset-ridge",
    city: "jaipur",
    title: "Nahargarh Sunset Ridge",
    subtitle: "Jaipur · Golden hour city panorama",
    tag: "Fort & Viewpoint",
    tagColorClass: "text-light-primary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDf3LwN_XDAnf18bFHnol8CcdZbZ_Uo2NiGxsWQvfWABIqoqEBc24BDUMcyyXyMxahhq5Fs81BmciDmzr0foFyp2f7XUhmKUr2aJB4dpnG2njogasL__cLQYmZJRbx5DD01dFOhG5GmQ_NYFlc23L33JQRKX1KXC0Z2ALmdf_OSecAX5-eMVe2PbIfJUlGdWBKXAl-5nRQL-3hgerxYz5FbEiKabJrLYZ8Z2pKHfgYAb9t9BBD7x6UiPUsURg",
    imageAlt: "Nahargarh Fort sunset overlook in Jaipur",
  },
  {
    id: "kakolem-secret-cove",
    city: "goa",
    title: "Kakolem Secret Cove",
    subtitle: "South Goa · Quiet cliffside beach",
    tag: "Hidden Gem",
    tagColorClass: "text-light-tertiary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrBLLGFVw0d5mcoOTPJFeM0mPWqEvTGc6AxFPhLUCYcmuUwcY4Z1uQxw_2BkN5BqHjXramXpiRjmpSJMy3YBz-4oNMCwkUgk8o-DEF2w6aN0fPGfnioZgxg03vKq5VJ6iSoVBQanbhcyzh3y2VWf2UOov4FCXq6h6LY269L18AxHsty8tkBaHQwwHpTG3a83QJDYVLQ-Xd1nhxUWthnLKMKiGW3XQqAstBveMxxC5c2aDzB1XVKntQ8aM2w",
    imageAlt: "Kakolem hidden cove beach in South Goa",
  },
  {
    id: "mandalpatti-peak",
    city: "coorg",
    title: "Mandalpatti Peak",
    subtitle: "Coorg · 4x4 ridge sunrise",
    tag: "Viewpoint",
    tagColorClass: "text-light-secondary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDtolk3Bzi917OFnkoGS7O5hC1erBi55YR-2erKuApWpco1ZehgRolNRaAhehf8yj6NlL26sB07LkziIZmiyDKrqnF9LISSbtEp0Dlj5I35zHT7nDTpNHzvSvfdknRaUHNv2MFbSLy54CBtSLF_1OFRJuOavN_9pkX29OpbiPhCkrDd_GOPOO7L41_1Ph8ECcehYIyhKPOxB4YhBe0bBIFvG4Hp9cZgPPSdN7uBN4FfwOSb-f83Uq3ffRg",
    imageAlt: "Mandalpatti misty viewpoint in Coorg",
  },
];

const DINING: DiningItem[] = [
  {
    id: "baba-au-rhum",
    city: "goa",
    title: "Baba Au Rhum",
    subtitle: "Anjuna · Sourdough, croissants & cold brew",
    tag: "Breakfast Café",
    tagColorClass: "text-light-primary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrANgCjAa47ZmhaB4aB7pHFPWqimIAAxpGK1rAL3jeaYz62lNHehngV-YRnbDmzojUhb2-N7qUurG3qk68qP9bwAcZWMP6_s4iaRtfiMl-JJYqg53hOinDDotPg7aqExYGW5NIHWly8j9pcmFSM7lFlet2OiA8BFCIZos3B71CeENzns97NyWYweWl3kYMdd00bo80m-sw2ePw_8OmEYBPdZmMoBBJDmkhtdkauyxZVSeW7zBTkvalVqOw",
    imageAlt: "Garden breakfast café in Assagao",
  },
  {
    id: "gunpowder-assagao",
    city: "goa",
    title: "Gunpowder Assagao",
    subtitle: "Assagao · Coastal thalis & toddy curries",
    tag: "Lunch",
    tagColorClass: "text-light-secondary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrBRQay6zORY9mz-kMLvAz4vOMTR9bGD7zGBfWjU1I7QDl1hILduGwgTK6Cxy7Wo_EIAiiucbryh0tPwpm63u-7TG842JUtNRwsE_Of_Q-gQaCI-SRbXZxf6Tsu2LWp_RTK6VIX5FyLwECcFH-Fh8oVNIe-Guma-R_mUxzzac7wBpf5i2RX4ixzLmcrYWqaY8gRh-HCrK8OxXP6Yx2zUwC4onaz1gLwqKKwmVUcZvB4c_iVJ3eWitHV0YRPF",
    imageAlt: "Heritage courtyard lunch spot in Goa",
    balanceText: true,
  },
  {
    id: "ambrai-terrace",
    city: "udaipur",
    title: "Ambrai Terrace",
    subtitle: "Pichola · Candlelit Rajasthani laal maas",
    tag: "Dinner",
    tagColorClass: "text-light-tertiary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDMteOCqQOmeVnPA7tPtkqe8gs3GMuIYcvQ9hCm20juWur5INrC5iDvHQV1io-ajL65i-diKSjqOvEm64Ax1ujBY93jj7yRnx0XbYyzyc3no_FGlnnvY4M52wQoEzGwDXKYcwmNAPtQWzN2RlE2bwiPi1GJHatJEEM-pbr_kf4ogaLT_FubAnYho33MvKLm9_tHU-4GYuz40cXOPb_CPY2Q-Ehi4aA3gzR2iw6i0ZqVmpxPQ-me1ROnotWtU9o",
    imageAlt: "Lakeside rooftop dinner in Udaipur",
  },
  {
    id: "old-city-pyaaz-kachori",
    city: "jaipur",
    title: "Old City Pyaaz Kachori",
    subtitle: "Jaipur · Spiced kachori & clay-cup lassi",
    tag: "Local Food",
    tagColorClass: "text-light-primary",
    image:
      "https://lh3.googleusercontent.com/aida/ALJJyrDf3LwN_XDAnf18bFHnol8CcdZbZ_Uo2NiGxsWQvfWABIqoqEBc24BDUMcyyXyMxahhq5Fs81BmciDmzr0foFyp2f7XUhmKUr2aJB4dpnG2njogasL__cLQYmZJRbx5DD01dFOhG5GmQ_NYFlc23L33JQRKX1KXC0Z2ALmdf_OSecAX5-eMVe2PbIfJUlGdWBKXAl-5nRQL-3hgerxYz5FbEiKabJrLYZ8Z2pKHfgYAb9t9BBD7x6UiPUsURg",
    imageAlt: "Traditional kachori and lassi stall in Jaipur",
  },
];

const EXPERIENCES: ExperienceItem[] = [
  {
    id: "assagao-chapora-sunrise",
    city: "goa",
    title: "Assagao to Chapora Sunrise Ride",
    description:
      "Quiet palm-lined backroads ending with filter coffee by the fort.",
    badge: "Scooty Loop · 3 hrs",
    badgeClass:
      "bg-light-secondary-container text-light-on-secondary-container",
    icon: "two_wheeler",
    iconColorClass: "text-light-secondary",
    price: "₹950",
    unit: "/ person",
  },
  {
    id: "coorg-coffee-walk",
    city: "coorg",
    title: "Coorg Coffee & Pepper Walk",
    description:
      "Guided bean-to-cup tasting inside a 1940s Madikeri plantation.",
    badge: "Estate Walk · 2 hrs",
    badgeClass:
      "bg-light-primary-container text-light-on-primary-container",
    icon: "local_cafe",
    iconColorClass: "text-light-primary",
    price: "₹1,200",
    unit: "/ person",
  },
  {
    id: "pichola-acoustic-evening",
    city: "udaipur",
    title: "Pichola Acoustic Courtyard Evening",
    description: "Private lakeside terrace chai and folk strings at dusk.",
    badge: "Couples · Sunset",
    badgeClass:
      "bg-light-tertiary-container text-light-on-tertiary-container",
    icon: "music_note",
    iconColorClass: "text-light-tertiary",
    price: "₹1,800",
    unit: "/ couple",
  },
];

const CITY_PILLS = [
  { value: "all", label: "All" },
  { value: "goa", label: "Goa" },
  { value: "manali", label: "Manali" },
  { value: "jaipur", label: "Jaipur" },
  { value: "udaipur", label: "Udaipur" },
  { value: "coorg", label: "Coorg" },
] as const;

const GUEST_OPTIONS = ["2 guests", "3 guests", "4 guests", "1 guest"];
const KNOWN_CITIES = ["goa", "manali", "jaipur", "udaipur", "coorg"] as const;

function resolveFilterMode(query: string) {
  const raw = query.trim().toLowerCase();
  if (raw === "" || raw === "all") {
    return { mode: "all", matchedCity: undefined as string | undefined };
  }
  const matchedCity = KNOWN_CITIES.find(
    (c) => raw === c || raw.indexOf(c) !== -1
  );
  return {
    mode: matchedCity || raw,
    matchedCity,
  };
}

export default function HomeDiscoveryPage() {
  const [activeMode, setActiveMode] = useState<BookingMode>("stays");
  const [searchInput, setSearchInput] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [guestIndex, setGuestIndex] = useState(0);
  const [aiInput, setAiInput] = useState("");
  const [aiVisible, setAiVisible] = useState(false);
  const [aiReply, setAiReply] = useState(
    "Recommended: Laterite Garden Villa in Assagao (₹4,200/night) with a Honda Activa 6G (₹499/day) 250m away."
  );
  const [wishlisted, setWishlisted] = useState<Record<string, boolean>>({});

  const { mode, matchedCity } = resolveFilterMode(activeFilter);

  function isCardVisible(cardCity: string, searchableText: string) {
    if (mode === "all") return true;
    if (cardCity.toLowerCase() === mode) return true;
    if (!matchedCity && searchableText.toLowerCase().indexOf(mode) !== -1) {
      return true;
    }
    return false;
  }

  const visibleStays = STAYS.filter((s) =>
    isCardVisible(
      s.city,
      `${s.title} ${s.location} ${s.badgeText} ${s.price} ${s.rating}`
    )
  );
  const visibleMustVisit = MUST_VISIT.filter((m) =>
    isCardVisible(m.city, `${m.title} ${m.subtitle} ${m.tag}`)
  );
  const visibleDining = DINING.filter((d) =>
    isCardVisible(d.city, `${d.title} ${d.subtitle} ${d.tag}`)
  );
  const visibleExperiences = EXPERIENCES.filter((ex) =>
    isCardVisible(ex.city, `${ex.title} ${ex.description} ${ex.badge}`)
  );

  const filterStatusText =
    mode === "all"
      ? `Showing ${visibleStays.length} verified stays across all destinations`
      : `Showing ${visibleStays.length} verified ${
          visibleStays.length === 1 ? "stay" : "stays"
        } for ${mode.charAt(0).toUpperCase() + mode.slice(1)}`;

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setActiveFilter(searchInput);
  }

  function handleSearchChange(value: string) {
    setSearchInput(value);
    if (value.trim() === "") {
      setActiveFilter("all");
    }
  }

  function handleCitySelect(city: string) {
    setSearchInput(
      city === "all" ? "" : city.charAt(0).toUpperCase() + city.slice(1)
    );
    setActiveFilter(city);
  }

  function handleResetFilter() {
    setSearchInput("");
    setActiveFilter("all");
  }

  function handleAiSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAiVisible(true);
  }

  function handleAiChipClick(reply: string) {
    setAiReply(reply);
    setAiVisible(true);
  }

  function toggleWishlist(e: MouseEvent<HTMLButtonElement>, stayId: string) {
    e.preventDefault();
    e.stopPropagation();
    setWishlisted((prev) => ({
      ...prev,
      [stayId]: !prev[stayId],
    }));
  }

  return (
    <div
      id="top"
      className="min-h-[1024px] w-full bg-light-surface flex flex-col"
      data-stitch-vh="min-h-[1024px]===min-h-screen"
    >
      {/* Web App Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                explore
              </span>
            </span>
            <span
              data-design-text-token="headline-sm"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Hopstay
            </span>
          </Link>

          {/* Mode Switcher Tabs */}
          <div
            data-component-id="tabs-with-icon"
            data-component-type="tabs"
            data-component-variant="with-icon"
          >
            <div
              role="tablist"
              aria-label="Hopstay booking modes"
              className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low p-1 border border-light-outline-variant"
            >
              <button
                role="tab"
                id="web-tab-stays"
                type="button"
                aria-selected={activeMode === "stays"}
                aria-controls="web-panel-stays"
                tabIndex={activeMode === "stays" ? 0 : -1}
                onClick={() => setActiveMode("stays")}
                className={`web-mode-tab inline-flex items-center gap-2 rounded-full px-4 py-2 font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                  activeMode === "stays"
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  villa
                </span>
                <span data-design-text-token="label-lg">Stays</span>
              </button>
              <button
                role="tab"
                id="web-tab-scooties"
                type="button"
                aria-selected={activeMode === "scooties"}
                aria-controls="web-panel-scooties"
                tabIndex={activeMode === "scooties" ? 0 : -1}
                onClick={() => setActiveMode("scooties")}
                className={`web-mode-tab inline-flex items-center gap-2 rounded-full px-4 py-2 font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                  activeMode === "scooties"
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  two_wheeler
                </span>
                <span data-design-text-token="label-lg">Scooties</span>
              </button>
              <button
                role="tab"
                id="web-tab-cars"
                type="button"
                aria-selected={activeMode === "cars"}
                aria-controls="web-panel-cars"
                tabIndex={activeMode === "cars" ? 0 : -1}
                onClick={() => setActiveMode("cars")}
                className={`web-mode-tab inline-flex items-center gap-2 rounded-full px-4 py-2 font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                  activeMode === "cars"
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  directions_car
                </span>
                <span data-design-text-token="label-lg">Cars</span>
              </button>
            </div>
          </div>

          {/* Global Actions */}
          <nav
            aria-label="Global actions"
            className="flex items-center gap-4 shrink-0"
          >
            <Link
              href="/search"
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Explore
            </Link>
            <Link
              href="/trips"
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Trips
            </Link>
            <Link
              data-component-id="button-with-icon"
              data-component-type="button"
              data-component-variant="with-icon"
              href="/askme"
              id="web-ai-header-btn"
              className="inline-flex items-center justify-center gap-2 h-10 rounded-full bg-light-tertiary px-4 text-light-on-tertiary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-tertiary-container"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <span data-design-text-token="label-lg">Ask Me</span>
            </Link>
            <Link
              data-component-id="button-icon"
              data-component-type="button"
              data-component-variant="icon"
              href="/account"
              aria-label="Account and profile"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[20px]">
                person
              </span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-8 py-8 flex flex-col gap-10">
        {/* Split Hero: Search Bar + Compact AI Ask Me Banner */}
        <section
          aria-label="Search and AI assistant"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          <div className="lg:col-span-7 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-2">
              <h1
                data-design-text-token="headline-lg"
                className="font-headline text-headline-lg text-light-on-surface text-balance"
              >
                Stays with scooties &amp; cars nearby
              </h1>
              <p
                data-design-text-token="body-lg"
                className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose"
              >
                Book curated weekend stays and pick up a helmet-ready scooty or
                SUV steps away whenever you want.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <form
                data-component-id="searchbar-standard"
                data-component-type="searchbar"
                data-component-variant="standard"
                role="search"
                onSubmit={handleSearchSubmit}
                className="flex flex-wrap md:flex-nowrap items-center w-full rounded-full bg-light-surface-container-low border border-light-outline-variant p-2 pl-5 gap-3 focus-within:border-light-primary"
              >
                <span
                  className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0"
                  aria-hidden="true"
                >
                  location_on
                </span>
                <input
                  id="web-search-input"
                  type="search"
                  aria-label="Search destination"
                  value={searchInput}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search Goa, Manali, Jaipur, Udaipur, Coorg..."
                  className="w-full bg-transparent border-none p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search stays"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-5 py-2.5 text-light-on-primary font-label text-label-lg shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <span data-design-text-token="label-lg">Search</span>
                </button>
              </form>

              {/* Check-in / Check-out / Guests Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-1.5">
                  <span
                    className="material-symbols-outlined text-[16px] text-light-primary"
                    aria-hidden="true"
                  >
                    calendar_today
                  </span>
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-light-on-surface-variant"
                  >
                    Check-in
                  </span>
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    12 Dec
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-1.5">
                  <span
                    className="material-symbols-outlined text-[16px] text-light-primary"
                    aria-hidden="true"
                  >
                    event
                  </span>
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-light-on-surface-variant"
                  >
                    Check-out
                  </span>
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    14 Dec
                  </span>
                </div>
                <button
                  type="button"
                  id="web-chip-guests"
                  onClick={() =>
                    setGuestIndex((prev) => (prev + 1) % GUEST_OPTIONS.length)
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-1.5 hover:border-light-primary transition-colors duration-state-change ease-state-change"
                >
                  <span
                    className="material-symbols-outlined text-[16px] text-light-secondary"
                    aria-hidden="true"
                  >
                    group
                  </span>
                  <span
                    data-design-text-token="label-md"
                    id="web-guests-label"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    {GUEST_OPTIONS[guestIndex]}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* AI Ask Me Card */}
          <div className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-[22px] text-light-tertiary"
                  aria-hidden="true"
                >
                  auto_awesome
                </span>
                <h2
                  data-design-text-token="headline-sm"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Ask Hopstay AI
                </h2>
              </div>
              <Link
                href="/askme"
                data-design-text-token="label-md"
                className="rounded-full bg-light-surface-container-low px-3 py-1 font-label text-label-md text-light-tertiary hover:bg-light-tertiary-container hover:text-light-on-tertiary-container transition-colors"
              >
                Open chat →
              </Link>
            </div>

            <form
              data-component-id="searchbar-with-suggestions"
              data-component-type="searchbar"
              data-component-variant="with-suggestions"
              role="search"
              onSubmit={handleAiSubmit}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center rounded-full bg-light-surface-container-low border border-light-tertiary p-1.5 pl-4 gap-2">
                <input
                  id="web-ai-input"
                  type="search"
                  aria-label="Ask Hopstay AI"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Ask me: Quiet Goa stay + scooty under ₹500..."
                  className="w-full bg-transparent border-none p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                />
                <button
                  type="submit"
                  id="web-ai-submit"
                  className="inline-flex items-center justify-center rounded-full bg-light-tertiary px-4 py-2 text-light-on-tertiary font-label text-label-md shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-tertiary-container"
                >
                  <span data-design-text-token="label-md">Ask Me</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleAiChipClick(
                      "Recommended: Laterite Garden Villa in Assagao (₹4,200/night) with a Honda Activa 6G (₹499/day) 250m away."
                    )
                  }
                  className="web-ai-chip rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1 font-body text-body-sm text-light-on-surface-variant hover:border-light-tertiary hover:text-light-on-surface"
                >
                  <span data-design-text-token="body-sm">
                    3-day Goa villa + scooty
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleAiChipClick(
                      "Recommended: Mistwood Estate Cabin in Madikeri (₹5,600/night) with a Compact Hill SUV (₹1,850/day) 600m away."
                    )
                  }
                  className="web-ai-chip rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1 font-body text-body-sm text-light-on-surface-variant hover:border-light-tertiary hover:text-light-on-surface"
                >
                  <span data-design-text-token="body-sm">
                    Coorg cabin + hill SUV
                  </span>
                </button>
              </div>
            </form>

            {aiVisible && (
              <div
                id="web-ai-response"
                className="rounded bg-light-surface-container-low p-3 border border-light-outline-variant"
              >
                <p
                  id="web-ai-response-text"
                  data-design-text-token="body-sm"
                  className="font-body text-body-sm text-light-on-surface"
                >
                  {aiReply}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Panel: Stays */}
        <section
          id="web-panel-stays"
          role="tabpanel"
          aria-labelledby="web-tab-stays"
          hidden={activeMode !== "stays"}
          className={activeMode === "stays" ? "flex flex-col gap-12" : "hidden"}
        >
          {/* Explore Destinations */}
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2
                  data-design-text-token="headline-md"
                  className="font-headline text-headline-md text-light-on-surface"
                >
                  Explore Destinations
                </h2>
                <p
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  Click a city to filter stays, spots, and food — or open the
                  full guide
                </p>
              </div>
              <Link
                href="/destinations/baga-beach-goa"
                data-design-text-token="label-lg"
                className="font-label text-label-lg text-light-primary hover:underline shrink-0"
              >
                View all guides →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 items-stretch">
              {DESTINATIONS.map((dest) => {
                const isSelected = mode === dest.city;
                return (
                  <a
                    key={dest.city}
                    href="#web-stays-grid"
                    onClick={() => handleCitySelect(dest.city)}
                    className={`web-dest-card group flex flex-col rounded-lg bg-light-surface-container-lowest border overflow-hidden hover:border-light-primary transition-colors duration-state-change ease-state-change ${
                      isSelected
                        ? "border-light-primary ring-1 ring-light-primary"
                        : "border-light-outline-variant"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-light-surface-container">
                      <img
                        src={dest.image}
                        alt={dest.alt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3.5 flex flex-col gap-0.5">
                      <h3
                        data-design-text-token="title-md"
                        className="font-title text-title-md text-light-on-surface"
                      >
                        {dest.name}
                      </h3>
                      <p
                        data-design-text-token="body-sm"
                        className="font-body text-body-sm text-light-on-surface-variant"
                      >
                        {dest.tagline}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Stays Grid */}
          <div id="web-stays-grid" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2
                  data-design-text-token="headline-md"
                  className="font-headline text-headline-md text-light-on-surface"
                >
                  Curated weekend stays
                </h2>
                <span
                  id="web-filter-status"
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  {filterStatusText}
                </span>
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter by destination"
              >
                {CITY_PILLS.map((pill) => {
                  const isMatch = mode === pill.value;
                  return (
                    <button
                      key={pill.value}
                      type="button"
                      onClick={() => handleCitySelect(pill.value)}
                      className={`web-city-pill rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors ${
                        isMatch
                          ? "bg-light-primary text-light-on-primary"
                          : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary"
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleStays.length === 0 && (
              <div
                id="web-stays-empty"
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-6 flex items-center justify-between gap-4"
              >
                <p
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface"
                >
                  No stays matched that destination filter yet. Explore the full
                  destination guide or reset filters.
                </p>
                <button
                  type="button"
                  id="web-reset-filter-btn"
                  onClick={handleResetFilter}
                  className="rounded-full bg-light-primary px-4 py-2 text-light-on-primary font-label text-label-md shrink-0"
                >
                  Show all stays
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              {visibleStays.map((stay) => {
                const isSaved = Boolean(wishlisted[stay.id]);
                return (
                  <article
                    key={stay.id}
                    data-component-id="card-elevated"
                    data-component-type="card"
                    data-component-variant="elevated"
                    className="filterable-card filterable-stay h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden transition-colors duration-state-change ease-state-change hover:border-light-outline"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-light-surface-container">
                      <Link
                        href="/stays/casa-mariposa-baga"
                        className="block w-full h-full"
                      >
                        <img
                          src={stay.image}
                          alt={stay.imageAlt}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Save ${stay.title} to wishlist`}
                        aria-pressed={isSaved}
                        onClick={(e) => toggleWishlist(e, stay.id)}
                        className={`wishlist-btn absolute top-3 right-3 inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant hover:text-light-primary transition-colors ${
                          isSaved
                            ? "text-light-primary"
                            : "text-light-on-surface"
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-[18px]"
                          style={{
                            fontVariationSettings: isSaved
                              ? "'FILL' 1"
                              : "'FILL' 0",
                          }}
                          aria-hidden="true"
                        >
                          favorite
                        </span>
                      </button>
                      <span
                        data-design-text-token="label-md"
                        className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-light-surface-container-lowest/95 px-2.5 py-1 font-label text-label-md text-light-secondary border border-light-outline-variant"
                      >
                        <span
                          className="material-symbols-outlined text-[15px]"
                          aria-hidden="true"
                        >
                          {stay.badgeIcon}
                        </span>
                        {stay.badgeText}
                      </span>
                    </div>
                    <Link
                      href="/stays/casa-mariposa-baga"
                      className="p-4 flex flex-col justify-between flex-1 gap-3"
                    >
                      <header className="flex items-start justify-between gap-2">
                        <div>
                          <h3
                            data-design-text-token="title-md"
                            className="font-title text-title-md text-light-on-surface"
                          >
                            {stay.title}
                          </h3>
                          <p
                            data-design-text-token="body-sm"
                            className="font-body text-body-sm text-light-on-surface-variant"
                          >
                            {stay.location}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="material-symbols-outlined text-[16px] text-light-primary"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                            aria-hidden="true"
                          >
                            star
                          </span>
                          <span
                            data-design-text-token="label-md"
                            className="font-label text-label-md text-light-on-surface tabular-nums"
                          >
                            {stay.rating}
                          </span>
                        </div>
                      </header>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
                        <p
                          data-design-text-token="mono-md"
                          className="font-mono text-mono-md text-light-on-surface tabular-nums"
                        >
                          {stay.price}{" "}
                          <span
                            data-design-text-token="body-sm"
                            className="font-body text-body-sm text-light-on-surface-variant"
                          >
                            / night
                          </span>
                        </p>
                        <span
                          data-design-text-token="label-md"
                          className="inline-flex items-center gap-1 font-label text-label-md text-light-secondary"
                        >
                          <span
                            className="material-symbols-outlined text-[14px]"
                            aria-hidden="true"
                          >
                            verified
                          </span>
                          Available
                        </span>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Must Visit */}
          {visibleMustVisit.length > 0 && (
            <div id="web-section-must-visit" className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2
                    data-design-text-token="headline-md"
                    className="font-headline text-headline-md text-light-on-surface"
                  >
                    Must Visit
                  </h2>
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    Beaches, forts, viewpoints, and hidden gems near your stay
                  </p>
                </div>
                <Link
                  href="/destinations/baga-beach-goa"
                  data-design-text-token="label-lg"
                  className="font-label text-label-lg text-light-primary hover:underline shrink-0"
                >
                  Explore spots →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
                {visibleMustVisit.map((spot) => (
                  <Link
                    key={spot.id}
                    href="/destinations/baga-beach-goa"
                    className="filterable-card flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden hover:border-light-primary transition-colors"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-light-surface-container">
                      <img
                        src={spot.image}
                        alt={spot.imageAlt}
                        className="w-full h-full object-cover"
                      />
                      <span
                        data-design-text-token="label-md"
                        className={`absolute top-3 left-3 rounded-full bg-light-surface-container-lowest/95 px-2.5 py-1 font-label text-label-md border border-light-outline-variant ${spot.tagColorClass}`}
                      >
                        {spot.tag}
                      </span>
                    </div>
                    <div className="p-4 flex flex-col gap-1">
                      <h3
                        data-design-text-token="title-md"
                        className="font-title text-title-md text-light-on-surface"
                      >
                        {spot.title}
                      </h3>
                      <p
                        data-design-text-token="body-sm"
                        className="font-body text-body-sm text-light-on-surface-variant"
                      >
                        {spot.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Must Try Dining */}
          {visibleDining.length > 0 && (
            <div id="web-section-dining" className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2
                    data-design-text-token="headline-md"
                    className="font-headline text-headline-md text-light-on-surface"
                  >
                    Must Try Dining
                  </h2>
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    Breakfast cafés, coastal lunches, candlelit dinners, and
                    local specialities
                  </p>
                </div>
                <Link
                  href="/destinations/baga-beach-goa"
                  data-design-text-token="label-lg"
                  className="font-label text-label-lg text-light-primary hover:underline shrink-0"
                >
                  All food picks →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
                {visibleDining.map((place) => (
                  <Link
                    key={place.id}
                    href="/destinations/baga-beach-goa"
                    className="filterable-card flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden hover:border-light-primary transition-colors"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-light-surface-container">
                      <img
                        src={place.image}
                        alt={place.imageAlt}
                        className="w-full h-full object-cover"
                      />
                      <span
                        data-design-text-token="label-md"
                        className={`absolute top-3 left-3 rounded-full bg-light-surface-container-lowest/95 px-2.5 py-1 font-label text-label-md border border-light-outline-variant ${place.tagColorClass}`}
                      >
                        {place.tag}
                      </span>
                    </div>
                    <div className="p-4 flex flex-col gap-1">
                      <h3
                        data-design-text-token="title-md"
                        className="font-title text-title-md text-light-on-surface"
                      >
                        {place.title}
                      </h3>
                      <p
                        data-design-text-token="body-sm"
                        className={`font-body text-body-sm text-light-on-surface-variant ${
                          place.balanceText ? "text-balance" : ""
                        }`}
                      >
                        {place.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Curated Experiences */}
          {visibleExperiences.length > 0 && (
            <div id="web-section-experiences" className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2
                    data-design-text-token="headline-md"
                    className="font-headline text-headline-md text-light-on-surface"
                  >
                    Curated Experiences
                  </h2>
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    Host-led rides, estate walks, and sunset rituals
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                {visibleExperiences.map((exp) => (
                  <Link
                    key={exp.id}
                    href="/destinations/baga-beach-goa"
                    className="filterable-card flex flex-col justify-between rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 gap-4 hover:border-light-primary transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <span
                          data-design-text-token="label-md"
                          className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 font-label text-label-md ${exp.badgeClass}`}
                        >
                          {exp.badge}
                        </span>
                        <h3
                          data-design-text-token="title-md"
                          className="font-title text-title-md text-light-on-surface mt-1"
                        >
                          {exp.title}
                        </h3>
                        <p
                          data-design-text-token="body-sm"
                          className="font-body text-body-sm text-light-on-surface-variant"
                        >
                          {exp.description}
                        </p>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[24px] shrink-0 ${exp.iconColorClass}`}
                        aria-hidden="true"
                      >
                        {exp.icon}
                      </span>
                    </div>
                    <p
                      data-design-text-token="mono-md"
                      className="font-mono text-mono-md text-light-on-surface tabular-nums"
                    >
                      {exp.price}{" "}
                      <span
                        data-design-text-token="body-sm"
                        className="font-body text-body-sm text-light-on-surface-variant"
                      >
                        {exp.unit}
                      </span>
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Separate Nearby Scooty & Car Rentals Strip */}
          <div className="flex flex-col gap-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2
                data-design-text-token="headline-md"
                className="font-headline text-headline-md text-light-on-surface"
              >
                Rent a scooty or car nearby
              </h2>
              <span
                data-design-text-token="body-md"
                className="font-body text-body-md text-light-on-surface-variant"
              >
                Book separately from your stay
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Vehicle 1 */}
              <article
                data-component-id="card-action"
                data-component-type="card"
                data-component-variant="action"
                className="h-full flex flex-col justify-between rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span
                      data-design-text-token="label-md"
                      className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container"
                    >
                      250m from Assagao stays
                    </span>
                    <h3
                      data-design-text-token="headline-sm"
                      className="font-headline text-headline-sm text-light-on-surface mt-1"
                    >
                      Honda Activa 6G
                    </h3>
                    <p
                      data-design-text-token="body-md"
                      className="font-body text-body-md text-light-on-surface-variant"
                    >
                      2 helmets included · Automatic · Self pickup
                    </p>
                  </div>
                  <img
                    src="https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk"
                    alt="White scooter parked on sunlit lane"
                    className="w-28 h-20 rounded object-cover shrink-0"
                  />
                </div>
                <footer className="flex items-center justify-between pt-4 border-t border-light-outline-variant">
                  <p
                    data-design-text-token="mono-md"
                    className="font-mono text-mono-md text-light-on-surface tabular-nums"
                  >
                    ₹499{" "}
                    <span
                      data-design-text-token="body-sm"
                      className="font-body text-body-sm text-light-on-surface-variant"
                    >
                      / day
                    </span>
                  </p>
                  <Link
                    href="/rides"
                    className="inline-flex items-center justify-center rounded-full bg-light-secondary px-5 py-2.5 text-light-on-secondary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90"
                  >
                    <span data-design-text-token="label-lg">Book scooty</span>
                  </Link>
                </footer>
              </article>

              {/* Vehicle 2 */}
              <article
                data-component-id="card-action"
                data-component-type="card"
                data-component-variant="action"
                className="h-full flex flex-col justify-between rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span
                      data-design-text-token="label-md"
                      className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container"
                    >
                      600m from Madikeri hub
                    </span>
                    <h3
                      data-design-text-token="headline-sm"
                      className="font-headline text-headline-sm text-light-on-surface mt-1"
                    >
                      Compact Hill SUV
                    </h3>
                    <p
                      data-design-text-token="body-md"
                      className="font-body text-body-md text-light-on-surface-variant"
                    >
                      5 seats · Automatic · Unlimited km
                    </p>
                  </div>
                  <img
                    src="https://lh3.googleusercontent.com/aida/ALJJyrCS99gkNOhIXXQg1OUEFgJ5ESVeZRaR-3i2FXuZKx9QGlHtx7JSarmNorI1ovlaOrljWE4EAm7EgHfWs8B71ZeI8PqjKN7dlzvEjnwIh_uxeraYpF0a2vuaKZW1grMl6NtgZ3C9C9gb1TUjsUyz-jLVEnuD0KPmQTw1afWH1yzWAsk4LOE1YpULci-SFCZYlTyJWJ9QMPSOgOtdDQpvXg_l_WOxkE9jQQZofxexLOlKLm8I7N2IFmSw6g"
                    alt="Silver compact SUV parked on scenic hill road"
                    className="w-28 h-20 rounded object-cover shrink-0"
                  />
                </div>
                <footer className="flex items-center justify-between pt-4 border-t border-light-outline-variant">
                  <p
                    data-design-text-token="mono-md"
                    className="font-mono text-mono-md text-light-on-surface tabular-nums"
                  >
                    ₹1,850{" "}
                    <span
                      data-design-text-token="body-sm"
                      className="font-body text-body-sm text-light-on-surface-variant"
                    >
                      / day
                    </span>
                  </p>
                  <Link
                    href="/rides"
                    className="inline-flex items-center justify-center rounded-full bg-light-secondary px-5 py-2.5 text-light-on-secondary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90"
                  >
                    <span data-design-text-token="label-lg">Book car</span>
                  </Link>
                </footer>
              </article>
            </div>
          </div>
        </section>

        {/* Panel: Scooties */}
        <section
          id="web-panel-scooties"
          role="tabpanel"
          aria-labelledby="web-tab-scooties"
          hidden={activeMode !== "scooties"}
          className={
            activeMode === "scooties" ? "flex flex-col gap-5" : "hidden"
          }
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Nearby scooty rentals
            </h2>
            <span
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Independent booking · 2 helmets included
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article
              data-component-id="card-action"
              data-component-type="card"
              data-component-variant="action"
              className="flex flex-col justify-between rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 gap-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <span
                    data-design-text-token="label-md"
                    className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container"
                  >
                    250m from Assagao stays
                  </span>
                  <h3
                    data-design-text-token="headline-sm"
                    className="font-headline text-headline-sm text-light-on-surface mt-1"
                  >
                    Honda Activa 6G
                  </h3>
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    2 helmets · Automatic · Self pickup
                  </p>
                </div>
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk"
                  alt="White scooter parked on sunlit lane"
                  className="w-28 h-20 rounded object-cover shrink-0"
                />
              </div>
              <footer className="flex items-center justify-between pt-4 border-t border-light-outline-variant">
                <p
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  ₹499{" "}
                  <span
                    data-design-text-token="body-sm"
                    className="font-body text-body-sm text-light-on-surface-variant"
                  >
                    / day
                  </span>
                </p>
                <Link
                  href="/rides"
                  className="inline-flex items-center justify-center rounded-full bg-light-secondary px-5 py-2.5 text-light-on-secondary font-label text-label-lg"
                >
                  <span data-design-text-token="label-lg">Book scooty</span>
                </Link>
              </footer>
            </article>
          </div>
        </section>

        {/* Panel: Cars */}
        <section
          id="web-panel-cars"
          role="tabpanel"
          aria-labelledby="web-tab-cars"
          hidden={activeMode !== "cars"}
          className={activeMode === "cars" ? "flex flex-col gap-5" : "hidden"}
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Nearby car rentals
            </h2>
            <span
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Independent booking · Unlimited km
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article
              data-component-id="card-action"
              data-component-type="card"
              data-component-variant="action"
              className="flex flex-col justify-between rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 gap-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <span
                    data-design-text-token="label-md"
                    className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container"
                  >
                    600m from Madikeri hub
                  </span>
                  <h3
                    data-design-text-token="headline-sm"
                    className="font-headline text-headline-sm text-light-on-surface mt-1"
                  >
                    Compact Hill SUV
                  </h3>
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    5 seats · Automatic · Unlimited km
                  </p>
                </div>
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrCS99gkNOhIXXQg1OUEFgJ5ESVeZRaR-3i2FXuZKx9QGlHtx7JSarmNorI1ovlaOrljWE4EAm7EgHfWs8B71ZeI8PqjKN7dlzvEjnwIh_uxeraYpF0a2vuaKZW1grMl6NtgZ3C9C9gb1TUjsUyz-jLVEnuD0KPmQTw1afWH1yzWAsk4LOE1YpULci-SFCZYlTyJWJ9QMPSOgOtdDQpvXg_l_WOxkE9jQQZofxexLOlKLm8I7N2IFmSw6g"
                  alt="Silver compact SUV parked on scenic hill road"
                  className="w-28 h-20 rounded object-cover shrink-0"
                />
              </div>
              <footer className="flex items-center justify-between pt-4 border-t border-light-outline-variant">
                <p
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  ₹1,850{" "}
                  <span
                    data-design-text-token="body-sm"
                    className="font-body text-body-sm text-light-on-surface-variant"
                  >
                    / day
                  </span>
                </p>
                <Link
                  href="/rides"
                  className="inline-flex items-center justify-center rounded-full bg-light-secondary px-5 py-2.5 text-light-on-secondary font-label text-label-lg"
                >
                  <span data-design-text-token="label-lg">Book car</span>
                </Link>
              </footer>
            </article>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-7xl mx-auto px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <p
            data-design-text-token="body-sm"
            className="font-body text-body-sm text-light-on-surface-variant"
          >
            Hopstay · Stays, nearby scooties &amp; cars, and AI trip planning
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/search"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Stays
            </Link>
            <Link
              href="/rides"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Scooty Rentals
            </Link>
            <Link
              href="/rides"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Car Rentals
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
