import { CATEGORY_MAP, DEMO_ACCOUNT } from "@/modules/shared/catalog";
import { addDays, toISODate } from "@/modules/shared/format";
import { CURRENT_HOST_LEGAL_VERSION, DEFAULT_LEGAL_DOCS } from "@/modules/shared/legal-defaults";
import { galleryFor } from "@/modules/shared/photos";
import { buildCleanState, PLACES, STATE_VERSION } from "@/modules/shared/seed";
import type {
  AppState,
  AuditEntry,
  Booking,
  CategoryId,
  CommissionEntry,
  CommissionPayment,
  CommissionRateChange,
  HostNotice,
  Listing,
  Payment,
  Review,
  Thread,
  Ticket,
  User,
} from "@/modules/shared/types";

/**
 * TEST-ONLY deterministic fixture state for Vitest unit/integration tests.
 * Never imported by production runtime code or bundled into production builds.
 */
export function buildTestFixtureState(): AppState {
  const base = buildCleanState();
  const today = toISODate(new Date());
  const iso = (d: string, t = "12:00") => `${d}T${t}:00`;

  const hostUsers: User[] = [
    {
      id: DEMO_ACCOUNT.host,
      uid: DEMO_ACCOUNT.host,
      name: "Олександр Коваленко",
      email: "host1@rovvela.test",
      phone: "+380 67 111 22 33",
      role: "host",
      canHost: true,
      status: "active",
      city: "Яремче",
      joinedAt: "2026-01-10",
      lastActive: iso(today, "10:00"),
      about: "Власник гірських садиб у Карпатах.",
      hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
      hostTermsAcceptedAt: "2026-01-10T10:00:00",
      activity: [],
    },
    {
      id: "h-2",
      uid: "h-2",
      name: "Марія Шевченко",
      email: "host2@rovvela.test",
      phone: "+380 67 222 33 44",
      role: "host",
      canHost: true,
      status: "active",
      city: "Львів",
      joinedAt: "2026-01-15",
      lastActive: iso(today, "11:00"),
      about: "Апартаменти та котеджі на заході України.",
      hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
      hostTermsAcceptedAt: "2026-01-15T11:00:00",
      activity: [],
    },
    {
      id: "h-3",
      uid: "h-3",
      name: "Андрій Мельник",
      email: "host3@rovvela.test",
      phone: "+380 67 333 44 55",
      role: "host",
      canHost: true,
      status: "active",
      city: "Одеса",
      joinedAt: "2026-01-20",
      lastActive: iso(today, "12:00"),
      about: "Глемпінги та кемпінги біля води.",
      hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
      hostTermsAcceptedAt: "2026-01-20T12:00:00",
      activity: [],
    },
  ];

  const travelerUsers: User[] = [
    {
      id: DEMO_ACCOUNT.traveler,
      uid: DEMO_ACCOUNT.traveler,
      name: "Наталія Ткаченко",
      email: "traveler1@rovvela.test",
      phone: "+380 95 100 20 30",
      role: "traveler",
      canHost: false,
      status: "active",
      city: "Київ",
      joinedAt: "2026-02-01",
      lastActive: iso(today, "09:30"),
      about: "Мандрую Україною вихідними.",
      activity: [],
    },
    {
      id: "t-2",
      uid: "t-2",
      name: "Дмитро Савченко",
      email: "traveler2@rovvela.test",
      phone: "+380 95 200 30 40",
      role: "traveler",
      canHost: false,
      status: "active",
      city: "Львів",
      joinedAt: "2026-02-05",
      lastActive: iso(today, "08:45"),
      about: "Люблю кемпінг і Карпати.",
      activity: [],
    },
  ];

  const adminUsers: User[] = [
    {
      id: DEMO_ACCOUNT.admin,
      uid: DEMO_ACCOUNT.admin,
      name: "Ірина Бондар",
      email: "admin@rovvela.test",
      phone: "+380 50 900 00 01",
      role: "admin",
      canHost: true,
      isTester: true,
      status: "active",
      city: "Київ",
      joinedAt: "2025-12-01",
      lastActive: iso(today, "12:00"),
      about: "Адміністратор платформи ROVVELA.",
      hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
      hostTermsAcceptedAt: "2025-12-01T12:00:00",
      activity: [],
    },
  ];

  const users: User[] = [...hostUsers, ...travelerUsers, ...adminUsers];

  const specs: Array<{
    id: string;
    category: CategoryId;
    title: string;
    region: string;
    city: string;
    price: number;
    guests: number;
    hostId: string;
  }> = [
    {
      id: "l-1",
      category: "cottage",
      title: "Карпатський котедж біля річки",
      region: "Івано-Франківська",
      city: "Яремче",
      price: 3400,
      guests: 6,
      hostId: DEMO_ACCOUNT.host,
    },
    {
      id: "l-2",
      category: "apartment",
      title: "Лофт у центрі Львова з балконом",
      region: "Львівська",
      city: "Львів",
      price: 2100,
      guests: 4,
      hostId: "h-2",
    },
    {
      id: "l-7",
      category: "glamping",
      title: "Купольний глемпінг серед сосен",
      region: "Закарпатська",
      city: "Пилипець",
      price: 4200,
      guests: 2,
      hostId: DEMO_ACCOUNT.host,
    },
    {
      id: "l-8",
      category: "house",
      title: "Будинок біля моря з терасою",
      region: "Одеська",
      city: "Одеса",
      price: 3800,
      guests: 6,
      hostId: "h-3",
    },
    {
      id: "l-11",
      category: "camping",
      title: "Кемпінг на березі Світязя",
      region: "Волинська",
      city: "Шацьк",
      price: 950,
      guests: 4,
      hostId: "h-2",
    },
    {
      id: "l-12",
      category: "guesthouse",
      title: "Садиба над каньйоном Бакоти",
      region: "Хмельницька",
      city: "Бакота",
      price: 2600,
      guests: 5,
      hostId: DEMO_ACCOUNT.host,
    },
    {
      id: "l-21",
      category: "rvpark",
      title: "Стоянка для автодомів біля Києва",
      region: "Київська",
      city: "Київ",
      price: 1200,
      guests: 4,
      hostId: "h-3",
    },
  ];

  const listings: Listing[] = specs.map((spec, idx) => {
    const place = PLACES.find((p) => p.region === spec.region);
    const cityGeo = place?.cities.find((c) => c.name === spec.city) ?? {
      name: spec.city,
      lat: 49.0 + idx * 0.2,
      lng: 24.5 + idx * 0.8,
    };
    const cat = CATEGORY_MAP[spec.category];
    return {
      id: spec.id,
      category: spec.category,
      title: spec.title,
      description: `Затишний ${cat.label.toLowerCase()} у локації ${spec.city} (${spec.region} область). Зручний доїзд, чистий простір, швидке заселення та прозорі умови проживання на платформі ROVVELA.`,
      guests: spec.guests,
      sleeps: spec.guests,
      bedrooms: Math.max(1, Math.ceil(spec.guests / 2)),
      beds: Math.max(1, Math.ceil(spec.guests / 2)),
      bathrooms: 1,
      features: cat.features.slice(0, 3),
      country: "Україна",
      region: spec.region,
      city: spec.city,
      address: `вул. Центральна, ${10 + idx * 3}`,
      lat: cityGeo.lat,
      lng: cityGeo.lng,
      photos: galleryFor(spec.category, idx),
      amenities: ["wifi", "parking", "kitchen", "heating"],
      price: spec.price,
      currency: "UAH",
      includedGuests: Math.min(2, spec.guests),
      extraGuestFee: 300,
      minNights: 1,
      deposit: 0,
      cancellation: "moderate",
      checkIn: "15:00",
      checkOut: "11:00",
      acceptedPaymentMethods: ["cash", "card_to_owner"],
      paymentInstructions: "Оплата власнику при заїзді готівкою або переказом на картку.",
      blockedDates: [],
      seasonal: [],
      status: "published",
      isDemo: false,
      hostId: spec.hostId,
      hostUid: spec.hostId,
      pausedBy: "",
      moderationNote: "",
      rating: 4.8,
      reviewsCount: 1,
      views: 42 + idx * 11,
      createdAt: "2026-02-10T10:00:00",
      updatedAt: "2026-02-10T10:00:00",
      history: [
        {
          at: "2026-02-10T10:00:00",
          actor: "Власник",
          action: "Опубліковано",
          note: "",
        },
      ],
    };
  });

  const pastFrom = addDays(today, -15);
  const pastTo = addDays(today, -12);
  const futureFrom = addDays(today, 20);
  const futureTo = addDays(today, 23);

  const bookings: Booking[] = [
    {
      id: "RV-1040",
      listingId: "l-1",
      hostId: DEMO_ACCOUNT.host,
      hostUid: DEMO_ACCOUNT.host,
      travelerId: DEMO_ACCOUNT.traveler,
      travelerUid: DEMO_ACCOUNT.traveler,
      from: pastFrom,
      to: pastTo,
      nights: 3,
      guests: 2,
      total: 10200,
      commission: 1020,
      commissionPct: 10,
      currency: "UAH",
      status: "completed",
      paymentMode: "test",
      paymentMethod: "cash",
      hostPaymentStatus: "owner_confirmed",
      createdAt: iso(addDays(today, -25), "10:00"),
      hostStayConfirmedAt: iso(pastTo, "12:00"),
    },
    {
      id: "RV-1041",
      listingId: "l-7",
      hostId: DEMO_ACCOUNT.host,
      hostUid: DEMO_ACCOUNT.host,
      travelerId: "t-2",
      travelerUid: "t-2",
      from: futureFrom,
      to: futureTo,
      nights: 3,
      guests: 2,
      total: 12600,
      commission: 1260,
      commissionPct: 10,
      currency: "UAH",
      status: "confirmed",
      paymentMode: "test",
      paymentMethod: "card_to_owner",
      hostPaymentStatus: "awaiting_onsite",
      createdAt: iso(addDays(today, -3), "14:00"),
    },
  ];

  const payments: Payment[] = [
    {
      id: "PAY-1040",
      bookingId: "RV-1040",
      type: "payment",
      amount: 10200,
      status: "success",
      at: iso(pastTo, "12:00"),
      party: "Олена Савченко",
      hostUid: DEMO_ACCOUNT.host,
      travelerUid: DEMO_ACCOUNT.traveler,
      currency: "UAH",
      provider: "direct_to_owner",
    },
  ];

  const commissionEntries: CommissionEntry[] = [
    {
      id: "CE-RV-1040",
      bookingId: "RV-1040",
      listingId: "l-1",
      hostId: DEMO_ACCOUNT.host,
      hostUid: DEMO_ACCOUNT.host,
      bookingTotal: 10200,
      commissionPct: 10,
      commissionAmount: 1020,
      paidAmount: 0,
      currency: "UAH",
      status: "unpaid",
      accruedAt: iso(pastTo, "12:00"),
      dueAt: addDays(pastTo, 14),
      createdAt: iso(pastTo, "12:00"),
      updatedAt: iso(pastTo, "12:00"),
    },
  ];

  const commissionPayments: CommissionPayment[] = [];
  const commissionRateHistory: CommissionRateChange[] = [];

  const reviews: Review[] = [
    {
      id: "rev-1",
      listingId: "l-1",
      authorId: DEMO_ACCOUNT.traveler,
      authorUid: DEMO_ACCOUNT.traveler,
      hostUid: DEMO_ACCOUNT.host,
      rating: 5,
      text: "Чудовий котедж, дуже чисто і зручне заселення.",
      at: iso(addDays(today, -10), "15:00"),
      status: "published",
      complaint: "",
      hiddenReason: "",
      reply: "",
    },
  ];

  const tickets: Ticket[] = [
    {
      id: "SUP-300",
      userId: DEMO_ACCOUNT.traveler,
      userUid: DEMO_ACCOUNT.traveler,
      from: "traveler",
      subject: "Питання щодо заселення",
      status: "open",
      updatedAt: iso(addDays(today, -1), "11:00"),
      messages: [
        {
          from: "user",
          text: "Підкажіть, чи можливий пізній заїзд?",
          at: iso(addDays(today, -1), "11:00"),
        },
      ],
    },
  ];

  const threads: Thread[] = [
    {
      id: "th-1",
      listingId: "l-1",
      travelerId: DEMO_ACCOUNT.traveler,
      travelerUid: DEMO_ACCOUNT.traveler,
      hostId: DEMO_ACCOUNT.host,
      hostUid: DEMO_ACCOUNT.host,
      unread: true,
      messages: [
        {
          from: "guest",
          text: "Добрий день! Чи є парковка біля будинку?",
          at: iso(addDays(today, -2), "10:15"),
        },
      ],
    },
  ];

  const notices: HostNotice[] = [
    {
      id: "n-1",
      hostId: DEMO_ACCOUNT.host,
      hostUid: DEMO_ACCOUNT.host,
      text: "Нове підтверджене бронювання RV-1041",
      at: iso(addDays(today, -3), "14:05"),
      read: false,
      bookingId: "RV-1041",
    },
  ];

  const audit: AuditEntry[] = [
    {
      id: "au-1",
      at: iso(addDays(today, -5), "09:00"),
      actor: "Ірина Бондар",
      action: "Оновлено налаштування платформи",
      target: "platform",
      result: "success",
    },
  ];

  return {
    ...base,
    version: STATE_VERSION,
    role: "traveler",
    users,
    listings,
    bookings,
    payments,
    commissionEntries,
    commissionPayments,
    commissionRateHistory,
    reviews,
    tickets,
    threads,
    notices,
    audit,
    favorites: ["l-12", "l-21"],
    legalDocs: DEFAULT_LEGAL_DOCS.map((d) => ({ ...d })),
  };
}
