import { strapiGet, unwrapSingle } from './lib/strapiClient';

export interface RegistrationSettingsType {
  _id: string;
  title: string;
  registrationImage?: any;
  // Nested shape expected by the registration page
  pricingDates: {
    earlyBirdEnd: string;
    nextRoundStart: string;
    nextRoundEnd: string;
    spotRegistrationStart: string;
  };
  registrationStatus: {
    isOpen: boolean;
    closedMessage: string;
  };
  conferenceDetails: {
    conferenceName: string;
    conferenceDate: string;
    venue: string;
    city: string;
    country: string;
  };
  contactInfo: {
    email: string;
    phone: string;
    supportEmail?: string;
  };
  paymentSettings: {
    currency: string;
    currencySymbol: string;
    paymentMethods: string[];
  };
  formSettings: {
    maxParticipants: number;
    requiredFields: string[];
  };
}

// Fetch from Strapi and reshape into the nested structure the page expects
export async function getRegistrationSettings(): Promise<RegistrationSettingsType | null> {
  try {
    const res = await strapiGet('registration-setting', { populate: 'registrationImage' });
    const raw = unwrapSingle(res);
    if (!raw) return null;

    return {
      _id: raw.documentId || 'strapi',
      title: raw.title || 'Registration Settings',
      registrationImage: raw.registrationImage || null,

      pricingDates: {
        earlyBirdEnd:          raw.earlyBirdEnd          || '',
        nextRoundStart:        raw.nextRoundStart         || '',
        nextRoundEnd:          raw.nextRoundEnd           || '',
        spotRegistrationStart: raw.spotRegistrationStart  || '',
      },
      registrationStatus: {
        isOpen:        raw.isRegistrationOpen !== false,
        closedMessage: raw.closedMessage || 'Registration is currently closed. Please check back later.',
      },
      conferenceDetails: {
        conferenceName: raw.conferenceName || '',
        conferenceDate: raw.conferenceDate || '',
        venue:          raw.venue          || '',
        city:           raw.city           || '',
        country:        raw.country        || '',
      },
      contactInfo: {
        email:        raw.contactEmail   || '',
        phone:        raw.contactPhone   || '',
        supportEmail: raw.supportEmail   || '',
      },
      paymentSettings: {
        currency:       raw.currency       || 'USD',
        currencySymbol: raw.currencySymbol || '$',
        paymentMethods: Array.isArray(raw.paymentMethods) ? raw.paymentMethods : ['card'],
      },
      formSettings: {
        maxParticipants: raw.maxParticipants || 10,
        requiredFields:  Array.isArray(raw.requiredFields) ? raw.requiredFields : ['firstName', 'lastName', 'email', 'phoneNumber', 'country'],
      },
    };
  } catch (error) {
    console.error('Error fetching registration settings from Strapi:', error);
    return null;
  }
}

export function getDefaultRegistrationSettings(): RegistrationSettingsType {
  return {
    _id: 'default',
    title: 'Registration Settings',
    pricingDates: {
      earlyBirdEnd:          '',
      nextRoundStart:        '',
      nextRoundEnd:          '',
      spotRegistrationStart: '',
    },
    registrationStatus: {
      isOpen:        true,
      closedMessage: 'Registration is currently closed. Please check back later.',
    },
    conferenceDetails: {
      conferenceName: 'International Conference on Business Education',
      conferenceDate: '',
      venue:          '',
      city:           '',
      country:        '',
    },
    contactInfo: {
      email:        '',
      phone:        '',
      supportEmail: '',
    },
    paymentSettings: {
      currency:       'USD',
      currencySymbol: '$',
      paymentMethods: ['card', 'netbanking', 'upi'],
    },
    formSettings: {
      maxParticipants: 10,
      requiredFields:  ['firstName', 'lastName', 'email', 'phoneNumber', 'country', 'fullPostalAddress'],
    },
  };
}

export async function getRegistrationSettingsWithFallback(): Promise<RegistrationSettingsType> {
  const settings = await getRegistrationSettings();
  return settings || getDefaultRegistrationSettings();
}
