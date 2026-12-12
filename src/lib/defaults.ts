import {
  HomepageSection,
  NoticeBoard,
  DeliveryFees,
  PlatformSettings,
  LegalPolicies,
} from './types';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  bKashNumber: '01711-000000',
  academyEmail: 'ershad@guitart.com',
  academyPhone: '+880 1711-000000',
  address: 'Banani, Dhaka-1213, Bangladesh',
  faviconUrl: '/favicon.ico',
  socialLinks: [],
};

export const DEFAULT_DELIVERY_FEES: DeliveryFees = {
  insideDhaka: 80,
  outsideDhaka: 150,
};

export const DEFAULT_NOTICE_BOARD: NoticeBoard = {
  isActive: false,
  title: '',
  message: '',
  type: 'announcement',
  linkLabel: '',
  linkUrl: '',
  updatedAt: '',
};

export const DEFAULT_CMS_SECTIONS: HomepageSection[] = [
  {
    id: 'sec-hero',
    title: 'Master the Art of Guitar with Ershad Zaman',
    subtitle:
      'Structured video lessons, custom tab notation, and one-on-one mentorship tailored for acoustic & electric guitarists.',
    content:
      'Elevate your musicality from foundational picking mechanics to virtuosic lead guitar solos.',
    imageUrl: '',
    buttonText: 'Explore Curriculum',
    buttonLink: '#curriculum',
    enabled: true,
    order: 1,
  },
  {
    id: 'sec-about',
    title: 'The Guitart Philosophy',
    subtitle:
      'Music is not just memorizing scale shapes — it is tone, touch, & timing.',
    content:
      'Guitart was founded to bridge the gap between mechanical technique and emotional guitar expression. Our curriculum builds rhythm precision, fingerboard visualization, and improvisational mastery.',
    imageUrl: '',
    enabled: true,
    order: 2,
  },
  {
    id: 'sec-instructor',
    title: 'Meet Your Mentor — Ershad Zaman',
    subtitle: 'Guitarist, composer, & lead mentor.',
    content:
      "With decades of studio recording, concert tours, and masterclass instruction, Guitart Academy brings a deep passion for unlocking every student's unique guitar voice.",
    imageUrl: '',
    buttonText: 'View Student Testimonials',
    buttonLink: '#testimonials',
    enabled: true,
    order: 3,
  },
  {
    id: 'sec-process',
    title: 'The 4-Step Learning Roadmap',
    subtitle: 'Proven pedagogical path from absolute beginner to stage performer.',
    content:
      '1. Foundation & Picking Mechanics -> 2. Scales, CAGED & Rhythm -> 3. Expressive Soloing & Phrasing -> 4. Advanced Virtuosity & Composition.',
    enabled: true,
    order: 4,
  },
  {
    id: 'sec-featured',
    title: 'Featured Academy Lessons',
    subtitle:
      'Hand-crafted modules designed with video breakdowns, audio backings, & downloadable tabs.',
    content:
      'Explore public lessons across Beginner, Intermediate, and Advanced tiers.',
    enabled: true,
    order: 5,
  },
  {
    id: 'sec-why',
    title: 'Why Study at Guitart Academy?',
    subtitle: 'The ultimate modern guitar learning environment.',
    content:
      'Direct instructor feedback, downloadable PDF tabs, high-definition video walkthroughs, and official merchandise.',
    enabled: true,
    order: 6,
  },
  {
    id: 'sec-testimonials',
    title: 'What Our Students Say',
    subtitle: 'Real stories from passionate guitarists at Guitart Academy.',
    content: 'Hear directly from enrolled students.',
    enabled: true,
    order: 7,
  },
  {
    id: 'sec-merch',
    title: 'Official Guitart Gear & Merchandise',
    subtitle: 'Signature picks, leather straps, apparel, and masterclass workbooks.',
    content: 'Gear crafted for passionate guitarists.',
    buttonText: 'Shop Merchandise',
    buttonLink: '/merchandise',
    enabled: true,
    order: 8,
  },
  {
    id: 'sec-cta',
    title: 'Ready to Transform Your Guitar Playing?',
    subtitle:
      'Enroll today and get instant access to your unlocked lessons & student portal.',
    content: 'Join Guitart Academy.',
    buttonText: 'Join Academy Now',
    buttonLink: '/signup',
    enabled: true,
    order: 9,
  },
];

export const DEFAULT_LEGAL_POLICIES: LegalPolicies = {
  privacyPolicy: {
    title: 'Privacy Policy',
    subtitle:
      'How Guitart protects your personal learning data, account credentials, & privacy.',
    lastUpdated: 'March 2026',
    content: `### 1. Academy Privacy Commitment
At **Guitart Academy**, we respect and safeguard the privacy of every student, guitarist, and website visitor. This policy explains what information we collect, how it is utilized for your musical education, and your confidentiality rights.

### 2. Information We Collect
When you register for an academy student account or order merchandise, we may collect:
- **Personal Identification**: Full name, contact email address, mobile phone number, and date of birth.
- **Musical Skill Level**: Selected guitar proficiency (Beginner, Intermediate, Advanced) to customize your curriculum roadmap.
- **Academic Progress Data**: Practice log timestamps, lesson completion statuses, attendance records, and teacher feedback.
- **Order & Transaction Data**: Shipping addresses, selected delivery zones, applied coupon codes, and bKash transaction identifiers. We do **not** store raw credit/debit card numbers.

### 3. How We Use Your Data
- To authenticate your student login and provide access to unlocked masterclasses and interactive tabs.
- To process and ship official Guitart merchandise and apparel to your doorstep.
- To notify you regarding upcoming live Q&A sessions, module unlock approvals, and academy announcements.
- To maintain security and prevent unauthorized account sharing.

### 4. 24-Hour Session Retention & Security
When you sign in to Guitart, your authentication session is saved in your browser for **24 hours**. After 24 hours, your session expires automatically and you will need to log in again to continue accessing your portal.

### 5. Third-Party Integrations
We partner with trusted service providers strictly to power our platform:
- **Firebase Authentication**: Secure Google OAuth and email verification services.
- **Cloudinary CDN**: Image and media asset storage.
- **MongoDB Atlas**: Encrypted database infrastructure.

### 6. Your Data Rights
You may update your profile information at any time from your student portal. To request full account deletion or data export, contact our administrative team.`,
  },
  termsOfService: {
    title: 'Terms of Service',
    subtitle:
      'Student enrollment agreements, curriculum copyright, & academy code of conduct.',
    lastUpdated: 'March 2026',
    content: `### 1. Acceptance of Terms
By accessing **Guitart**, registering as a student, or purchasing masterclass merchandise, you agree to comply with and be bound by these Terms of Service. If you do not agree with any part of these terms, please do not use our services.

### 2. Student Enrollment & Account Verification
- Registration requires valid personal details including full legal name, active mobile number, and email address.
- All new student registrations undergo administrative review by academy instructors.
- Accounts with **"Pending"** status will gain access to curriculum modules once enrollment verification is completed by the administration.
- You are responsible for maintaining the confidentiality of your account credentials. Account sharing or credential distribution is strictly prohibited.

### 3. Intellectual Property & Copyright
All educational video lectures, multi-angle guitar masterclasses, custom TAB notation files, studio backing tracks, and learning roadmaps hosted on Guitart are the exclusive intellectual property of **Guitart Academy**.
- Content is licensed strictly for personal, non-commercial guitar practice by the registered student.
- Downloading, screen recording, republishing, re-distributing, or broadcasting any lesson materials without prior written consent is a direct copyright violation and will result in immediate termination without refund.

### 4. Merchandise Orders & Deliveries
- Merchandise prices are listed in Bangladeshi Taka (৳ BDT) and include applicable platform charges.
- Standard delivery timelines: **24–48 Hours** for Inside Dhaka and **2–4 Business Days** for Outside Dhaka.
- Defective or damaged merchandise items are eligible for free replacement within **7 days** of delivery.

### 5. Code of Conduct & Academic Integrity
Students are expected to maintain respectful behavior within academy forums, live masterclasses, and instructor Q&A sessions. Harassment, disruptive conduct, or academic dishonesty will lead to immediate account suspension.`,
  },
  bkashFaq: {
    title: 'bKash Payment FAQ',
    subtitle:
      'Step-by-step guidance for course enrollment payments, gear purchases, & TrxID verification.',
    lastUpdated: 'March 2026',
    content: `### 1. How do I pay using bKash?
Paying for your Guitart merchandise or academy enrollment is simple and fast:
1. Open your **bKash App** on your smartphone.
2. Select **"Send Money"** (or Payment if using a merchant QR code).
3. Enter our official Academy Number shown on the checkout screen.
4. Enter the exact **Total Payable Amount** shown at checkout.
5. In the reference field, write your **Name** or **Order ID**.
6. Complete the transaction and copy your **Transaction ID (TrxID)** into the Guitart checkout screen.

### 2. How long does bKash verification take?
- Once you submit your order with the TrxID, our billing department verifies the transaction against our merchant ledger.
- You can check your order status under **My Orders** in the student portal.

### 3. What if I entered the wrong TrxID or made a typo?
Reach out to our billing support immediately with your Order ID, student email, and the screenshot of your bKash transaction so our admin team can manually match and verify your payment.`,
  },
};
