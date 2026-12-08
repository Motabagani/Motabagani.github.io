// Service catalogue, generated from the web app's Safeer catalogue
// (src/rafeeq/data/catalog.js). 7 groups, 32 services, each with its
// real approval flow. Icons are the web's icon keys (components/Icon.tsx).
import type { IconName } from '@/components/Icon';

export type Bi = { ar: string; en: string };
export type Group = { key: string; icon: IconName; name: Bi };
export type Service = {
  id: string; group: string; icon: IconName;
  flow: string | null; danger: boolean; view: boolean; route: string | null;
  name: Bi; desc: Bi;
};

export const GROUPS: Group[] = [
  {
    "key": "account",
    "icon": "user",
    "name": {
      "ar": "حسابي",
      "en": "My account"
    }
  },
  {
    "key": "letters",
    "icon": "doc",
    "name": {
      "ar": "الخطابات",
      "en": "Letters"
    }
  },
  {
    "key": "travel",
    "icon": "plane",
    "name": {
      "ar": "السفر",
      "en": "Travel"
    }
  },
  {
    "key": "money",
    "icon": "wallet",
    "name": {
      "ar": "المالية",
      "en": "Money"
    }
  },
  {
    "key": "study",
    "icon": "cap",
    "name": {
      "ar": "دراستي",
      "en": "My study"
    }
  },
  {
    "key": "mission",
    "icon": "route",
    "name": {
      "ar": "بعثتي",
      "en": "My scholarship"
    }
  },
  {
    "key": "help",
    "icon": "chat",
    "name": {
      "ar": "المساعدة",
      "en": "Help"
    }
  }
];

export const SERVICES: Service[] = [
  {
    "id": "profile",
    "group": "account",
    "icon": "user",
    "flow": "two",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تحديث الملف الشخصي",
      "en": "Update profile"
    },
    "desc": {
      "ar": "راجِع بياناتك وحدِّث بريدك وجوّالك وحالتك الاجتماعية",
      "en": "Review your record and update your contact details"
    }
  },
  {
    "id": "visadata",
    "group": "account",
    "icon": "flag",
    "flow": "two",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تحديث الملف الشخصي: بيانات التأشيرة",
      "en": "Update profile: visa data"
    },
    "desc": {
      "ar": "تأشيرة جديدة أو مجددة، أو تأشيرة دولة دراستك الجديدة بعد الانتقال",
      "en": "A new or renewed visa, or the visa for your new country after a transfer"
    }
  },
  {
    "id": "bank",
    "group": "account",
    "icon": "bank",
    "flow": "two",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تحديث البيانات البنكية",
      "en": "Update bank details"
    },
    "desc": {
      "ar": "الحساب الذي تُودَع فيه مخصصاتك",
      "en": "The account your allowance is paid into"
    }
  },
  {
    "id": "extra",
    "group": "account",
    "icon": "seal",
    "flow": "two",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تحديث البيانات الإضافية",
      "en": "Update additional data"
    },
    "desc": {
      "ar": "الرتبة العسكرية أو بيانات الإعاقة",
      "en": "Military rank or disability information"
    }
  },
  {
    "id": "definition",
    "group": "letters",
    "icon": "doc",
    "flow": "evalOnly",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "خطاب تعريف",
      "en": "Definition letter"
    },
    "desc": {
      "ar": "خطاب رسمي للسفارة أو البنك أو السكن أو أي جهة",
      "en": "An official letter for an embassy, bank, landlord or any other body"
    }
  },
  {
    "id": "ticket",
    "group": "travel",
    "icon": "plane",
    "flow": "ticket",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تذاكر السفر",
      "en": "Travel tickets"
    },
    "desc": {
      "ar": "طلب التذكرة وحجزها في طلب واحد",
      "en": "Request and book your ticket in one go"
    }
  },
  {
    "id": "statement",
    "group": "money",
    "icon": "wallet",
    "flow": null,
    "danger": false,
    "view": true,
    "route": "statement",
    "name": {
      "ar": "كشف الحساب",
      "en": "Account statement"
    },
    "desc": {
      "ar": "مخصصاتك وتعويضاتك وحسمياتك",
      "en": "Your allowances, compensations and deductions"
    }
  },
  {
    "id": "guarantee",
    "group": "money",
    "icon": "seal",
    "flow": "two",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "الضمان المالي",
      "en": "Financial guarantee"
    },
    "desc": {
      "ar": "إشعار الجامعة أو المستشفى بأن الملحقية تسدّد عنك",
      "en": "Tells a university or hospital the mission will pay on your behalf"
    }
  },
  {
    "id": "compensation",
    "group": "money",
    "icon": "wallet",
    "flow": "fin",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تعويض",
      "en": "Compensation"
    },
    "desc": {
      "ar": "استرداد مصروف تحمّلتَه أو بدل لم يصلك",
      "en": "Get back an expense you covered or an allowance you did not receive"
    }
  },
  {
    "id": "allocation",
    "group": "money",
    "icon": "wallet",
    "flow": "full",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تعديل المخصص المالي",
      "en": "Adjust my allowance"
    },
    "desc": {
      "ar": "إيقاف الصرف أو إعادته أو تمديده",
      "en": "Stop, resume or extend your payments"
    }
  },
  {
    "id": "differences",
    "group": "money",
    "icon": "wallet",
    "flow": "fin",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "صرف فروقات",
      "en": "Back payments"
    },
    "desc": {
      "ar": "فترة لم تستلم فيها مخصصاتك",
      "en": "A period your allowance was not paid"
    }
  },
  {
    "id": "reports",
    "group": "study",
    "icon": "cap",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "التقارير الدراسية",
      "en": "Academic reports"
    },
    "desc": {
      "ar": "درجاتك في مواد كل فصل، وبوابة مكافأة التميز",
      "en": "Your grades for each term's courses, and the way into the excellence award"
    }
  },
  {
    "id": "courses",
    "group": "study",
    "icon": "cap",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "دراسة مواد ودورات",
      "en": "Extra courses & training"
    },
    "desc": {
      "ar": "مواد في جامعة أخرى أو عبر الإنترنت أو دورة تدريبية",
      "en": "Courses at another university, online, or a training course"
    }
  },
  {
    "id": "scitrip",
    "group": "study",
    "icon": "globe",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تنقلات علمية",
      "en": "Scientific travel"
    },
    "desc": {
      "ar": "رحلة علمية أو حضور ندوة أو مؤتمر",
      "en": "A research trip, seminar or conference"
    }
  },
  {
    "id": "tutoring",
    "group": "study",
    "icon": "cap",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "دروس خصوصية",
      "en": "Private tutoring"
    },
    "desc": {
      "ar": "دعم في مادة مسجّلة هذا الفصل",
      "en": "Help with a course you are registered for"
    }
  },
  {
    "id": "change",
    "group": "study",
    "icon": "swap",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تغيير في دراستي",
      "en": "Change my study"
    },
    "desc": {
      "ar": "التخصص أو الجامعة أو معهد اللغة أو الدولة",
      "en": "Your major, university, language institute or country"
    }
  },
  {
    "id": "repeat",
    "group": "study",
    "icon": "refresh",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "إعادة سنة دراسية",
      "en": "Repeat a year"
    },
    "desc": {
      "ar": "للجامعات ذات النظام السنوي عند الرسوب في مادة",
      "en": "For annual-system universities, after failing a course"
    }
  },
  {
    "id": "warning",
    "group": "study",
    "icon": "alert",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "إلغاء إنذار دراسي",
      "en": "Lift an academic warning"
    },
    "desc": {
      "ar": "طلب رفع إنذار مسجّل عليك",
      "en": "Ask for a warning on your record to be lifted"
    }
  },
  {
    "id": "studyplan",
    "group": "study",
    "icon": "route",
    "flow": "evalOnly",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "الخطة الدراسية",
      "en": "Study plan"
    },
    "desc": {
      "ar": "خطة مرحلتك الحالية، وأي تعديل عليها يعتمده مشرفك",
      "en": "The plan for your current stage; any change is approved by your advisor"
    }
  },
  {
    "id": "timeline",
    "group": "mission",
    "icon": "route",
    "flow": null,
    "danger": false,
    "view": true,
    "route": "timeline",
    "name": {
      "ar": "الخط الزمني",
      "en": "Timeline"
    },
    "desc": {
      "ar": "مسيرة بعثتك من القبول حتى اليوم",
      "en": "Your scholarship from acceptance to today"
    }
  },
  {
    "id": "companions",
    "group": "mission",
    "icon": "users",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "المرافقون",
      "en": "Companions"
    },
    "desc": {
      "ar": "إضافة مرافق أو تعديله أو إنهاء العلاقة",
      "en": "Add or edit a companion, or end the relationship"
    }
  },
  {
    "id": "validity",
    "group": "mission",
    "icon": "seal",
    "flow": "audit",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تحديث صلاحية القرار",
      "en": "Renew decision validity"
    },
    "desc": {
      "ar": "تجديد قرار ابتعاثك إن انتهت صلاحيته قبل المباشرة",
      "en": "Renew your decision if it expires before you commence"
    }
  },
  {
    "id": "timing",
    "group": "mission",
    "icon": "clock",
    "flow": "audit",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "تعديل توقيتات البعثة",
      "en": "Scholarship dates"
    },
    "desc": {
      "ar": "تمديد أو تأجيل أو تعديل بداية ونهاية بعثتك",
      "en": "Extend, defer, or move the start and end of your scholarship"
    }
  },
  {
    "id": "upgrade",
    "group": "mission",
    "icon": "cap",
    "flow": "fin",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "ترقية البعثة",
      "en": "Upgrade scholarship"
    },
    "desc": {
      "ar": "الانتقال إلى مرحلة دراسية أعلى",
      "en": "Move up to a higher degree"
    }
  },
  {
    "id": "reopen",
    "group": "mission",
    "icon": "refresh",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "إعادة لعضوية البعثة",
      "en": "Restore membership"
    },
    "desc": {
      "ar": "إن أُوقفت بعثتك وأُغلق ملفك لغير التخرج",
      "en": "If your scholarship was stopped and your file closed, other than by graduating"
    }
  },
  {
    "id": "separate",
    "group": "mission",
    "icon": "users",
    "flow": "three",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "فصل بعثة تابعة",
      "en": "Separate a dependent scholarship"
    },
    "desc": {
      "ar": "فصل بعثة مرافق عن بعثتك",
      "en": "Detach a companion's scholarship from yours"
    }
  },
  {
    "id": "endstudy",
    "group": "mission",
    "icon": "flag",
    "flow": "fin",
    "danger": true,
    "view": false,
    "route": null,
    "name": {
      "ar": "إنهاء دراسة",
      "en": "End study"
    },
    "desc": {
      "ar": "عند التخرج، أو إن قررت ألّا تكمل",
      "en": "On graduating, or if you decide not to continue"
    }
  },
  {
    "id": "cancelNomination",
    "group": "mission",
    "icon": "flag",
    "flow": "two",
    "danger": true,
    "view": false,
    "route": null,
    "name": {
      "ar": "إلغاء الترشيح",
      "en": "Withdraw from nomination"
    },
    "desc": {
      "ar": "إن لم تعد ترغب في الابتعاث",
      "en": "If you no longer wish to take up the scholarship"
    }
  },
  {
    "id": "cancelDecision",
    "group": "mission",
    "icon": "flag",
    "flow": "two",
    "danger": true,
    "view": false,
    "route": null,
    "name": {
      "ar": "إلغاء قرار الابتعاث",
      "en": "Cancel scholarship decision"
    },
    "desc": {
      "ar": "لقرار لم تتم المباشرة عليه",
      "en": "For a decision you have not commenced on"
    }
  },
  {
    "id": "inquiry",
    "group": "help",
    "icon": "chat",
    "flow": null,
    "danger": false,
    "view": true,
    "route": "messages",
    "name": {
      "ar": "اسأل مشرفك",
      "en": "Ask your advisor"
    },
    "desc": {
      "ar": "محادثة مباشرة، بلا نماذج ولا أرقام تذاكر",
      "en": "A direct conversation, with no forms or ticket numbers"
    }
  },
  {
    "id": "appointment",
    "group": "help",
    "icon": "cal",
    "flow": "two",
    "danger": false,
    "view": false,
    "route": null,
    "name": {
      "ar": "حجز موعد",
      "en": "Book an appointment"
    },
    "desc": {
      "ar": "لقاء مع الملحقية حضوريًا أو عن بُعد",
      "en": "Meet the mission in person or remotely"
    }
  },
  {
    "id": "support",
    "group": "help",
    "icon": "info",
    "flow": null,
    "danger": false,
    "view": true,
    "route": "messages/new/tech",
    "name": {
      "ar": "مشكلة تقنية",
      "en": "Technical problem"
    },
    "desc": {
      "ar": "أخبرنا بما تعطّل في المنصة",
      "en": "Tell us what broke in the portal"
    }
  }
];

// Approval flows and the human label for each stage (the guide's vocabulary).
export const FLOW: Record<string, string[]> = {
  "two": [
    "submit",
    "approve"
  ],
  "evalOnly": [
    "submit",
    "review"
  ],
  "three": [
    "submit",
    "review",
    "approve"
  ],
  "audit": [
    "submit",
    "review",
    "audit",
    "approve"
  ],
  "fin": [
    "submit",
    "review",
    "approve",
    "finance"
  ],
  "full": [
    "submit",
    "review",
    "audit",
    "approve",
    "finance"
  ],
  "ticket": [
    "submit",
    "review",
    "approve",
    "airline"
  ],
  "ask": [
    "submit",
    "reply"
  ]
};

export const STAGE: Record<string, Bi> = {
  "submit": {
    "ar": "التقديم",
    "en": "Submission"
  },
  "review": {
    "ar": "التقييم",
    "en": "Evaluation"
  },
  "audit": {
    "ar": "التدقيق",
    "en": "Audit"
  },
  "approve": {
    "ar": "الاعتماد",
    "en": "Approval"
  },
  "finance": {
    "ar": "اعتماد الإدارة المالية",
    "en": "Finance approval"
  },
  "airline": {
    "ar": "الحجز لدى الخطوط السعودية",
    "en": "Booking with Saudia"
  },
  "reply": {
    "ar": "الرد",
    "en": "Reply"
  }
};

export const groupName = (key: string) => GROUPS.find((g) => g.key === key)?.name ?? { ar: key, en: key };
export const serviceById = (id: string) => SERVICES.find((s) => s.id === id);
