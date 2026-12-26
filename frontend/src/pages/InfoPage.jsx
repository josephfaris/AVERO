import { ArrowLeft, FileText, HelpCircle, ShieldCheck, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const PAGES = {
  shipping: {
    icon: Truck,
    en: {
      eyebrow: 'Delivery & Returns',
      title: 'Shipping & Exchange Policy',
      intro: 'We deliver across all 27 Egyptian governorates with Cash on Delivery so you can inspect your order before paying.',
      sections: [
        {
          heading: 'Delivery Times & Rates',
          body: 'Cairo & Giza: 1–2 business days (60 EGP). Alexandria & Delta: 2–3 business days. Upper Egypt, Canal Cities & Red Sea/Sinai: 3–6 business days. Exact governorate fees appear automatically at checkout. Orders above the free-shipping threshold ship free.',
        },
        {
          heading: '14-Day Easy Exchange & Return',
          body: 'If a size or color does not fit, request an exchange or return within 14 days of delivery. Items must be unworn, unwashed, and in original packaging with tags attached.',
        },
        {
          heading: 'How to Request an Exchange',
          body: 'Send your order number on WhatsApp or visit Track Order. Our team will arrange courier pickup and replacement quickly.',
        },
      ],
    },
    ar: {
      eyebrow: 'الشحن والاستبدال',
      title: 'سياسة الشحن والاستبدال والاسترجاع',
      intro: 'نوصل لجميع محافظات مصر (27 محافظة) مع إمكانية الدفع عند الاستلام والمعاينة قبل الدفع.',
      sections: [
        {
          heading: 'مواعيد وأسعار الشحن',
          body: 'القاهرة والجيزة: 1–2 يوم عمل (60 ج.م). الإسكندرية والدلتا: 2–3 أيام عمل. الصعيد ومدن القناة والبحر الأحمر وسيناء: 3–6 أيام عمل. تظهر تكلفة الشحن تلقائياً عند إتمام الطلب، والشحن مجاني فوق الحد المعلن في الموقع.',
        },
        {
          heading: 'الاستبدال والاسترجاع خلال 14 يوماً',
          body: 'إذا كان المقاس أو اللون غير مناسب، يمكنك طلب الاستبدال أو الاسترجاع خلال 14 يوماً من تاريخ الاستلام، بشرط أن تكون القطعة بحالتها الأصلية وغير مستخدمة أو مغسولة.',
        },
        {
          heading: 'طريقة طلب الاستبدال',
          body: 'تواصل معنا عبر واتساب برقم الطلب أو من خلال صفحة تتبع الطلب، وسنقوم بترتيب المندوب للاستبدال في أسرع وقت.',
        },
      ],
    },
  },
  privacy: {
    icon: ShieldCheck,
    en: {
      eyebrow: 'Your Privacy',
      title: 'Privacy Policy',
      intro: 'We respect your privacy and collect only what is needed to fulfill your orders and support you.',
      sections: [
        {
          heading: 'Information We Collect',
          body: 'When you place an order, create an account, or request a restock alert, we store your name, phone number, email (optional), and delivery address.',
        },
        {
          heading: 'How We Use It',
          body: 'Your details are used strictly to confirm and deliver your order, send requested restock notifications, and provide customer support. We never sell your personal information to third parties.',
        },
        {
          heading: 'Account & Data Deletion',
          body: 'You can update your saved addresses and profile anytime in My Account. Contact us on WhatsApp if you wish to delete your account or personal data.',
        },
      ],
    },
    ar: {
      eyebrow: 'خصوصيتك',
      title: 'سياسة الخصوصية',
      intro: 'نحترم خصوصيتك ونجمع فقط البيانات اللازمة لتنفيذ طلباتك وخدمتك بشكل أفضل.',
      sections: [
        {
          heading: 'البيانات التي نجمعها',
          body: 'عند عمل طلب أو إنشاء حساب أو تسجيل طلب إشعار بتوفر منتج، نحفظ الاسم، رقم الهاتف، البريد الإلكتروني (اختياري)، وعنوان التوصيل.',
        },
        {
          heading: 'كيف نستخدم بياناتك',
          body: 'تُستخدم بياناتك فقط لتأكيد وتوصيل طلباتك، إرسال إشعارات التوفر التي طلبتها، وخدمة العملاء. لا نبيع أو نشارك بياناتك مع أي طرف ثالث لأغراض إعلانية.',
        },
        {
          heading: 'تعديل أو حذف البيانات',
          body: 'يمكنك تعديل بياناتك وعناوينك في أي وقت من صفحة حسابي، أو التواصل معنا عبر واتساب لطلب حذف الحساب.',
        },
      ],
    },
  },
  terms: {
    icon: FileText,
    en: {
      eyebrow: 'Legal',
      title: 'Terms & Conditions',
      intro: 'By using the Avero online store, you agree to the terms below.',
      sections: [
        {
          heading: 'Pricing & Availability',
          body: 'All prices are listed in Egyptian Pounds (EGP). Items marked Out of Stock cannot be ordered until restocked. We reserve the right to update prices and availability without prior notice.',
        },
        {
          heading: 'Order Confirmation',
          body: 'Orders placed with Cash on Delivery may be confirmed via WhatsApp or phone call before dispatch to ensure accurate delivery details.',
        },
        {
          heading: 'Product Care & Colors',
          body: 'We strive to display colors accurately; slight variations may occur depending on screen settings. Please follow the fabric care instructions listed on each product page.',
        },
      ],
    },
    ar: {
      eyebrow: 'قانوني',
      title: 'الشروط والأحكام',
      intro: 'باستخدامك لمتجر Avero الإلكتروني فإنك توافق على الشروط التالية.',
      sections: [
        {
          heading: 'الأسعار والتوفر',
          body: 'جميع الأسعار معروضة بالجنيه المصري (ج.م). المنتجات المعلّم عليها "غير متوفر حالياً" لا يمكن طلبها حتى إعادة توفيرها، وقد تتغير الأسعار أو التوفر دون إشعار مسبق.',
        },
        {
          heading: 'تأكيد الطلبات',
          body: 'قد يتم تأكيد طلبات الدفع عند الاستلام عبر رسالة واتساب أو مكالمة هاتفية قبل الشحن للتأكد من دقة بيانات التوصيل.',
        },
        {
          heading: 'الألوان والعناية بالمنتجات',
          body: 'نحرص على عرض الألوان بدقة قدر الإمكان، وقد يوجد اختلاف بسيط حسب إعدادات الشاشة. يُرجى اتباع تعليمات الغسيل والعناية الموضحة في صفحة كل منتج.',
        },
      ],
    },
  },
  faq: {
    icon: HelpCircle,
    en: {
      eyebrow: 'Help Center',
      title: 'Frequently Asked Questions',
      intro: 'Quick answers about ordering, delivery, sizing, and restocks at Avero.',
      sections: [
        {
          heading: 'How do I pay for my order?',
          body: 'We offer Cash on Delivery (COD) across all Egyptian governorates so you can pay when your parcel arrives.',
        },
        {
          heading: 'When will Out of Stock items return?',
          body: 'Open any Out of Stock product page and submit your WhatsApp number or email under "Notify Me When Back in Stock". You will be the first to know when new stock arrives.',
        },
        {
          heading: 'How can I track my order?',
          body: 'Use the Track Order page in the top menu with your order number (e.g. AV-...) and phone number.',
        },
        {
          heading: 'Can I switch between English and Arabic?',
          body: 'Yes! Click the language toggle button in the top bar anytime to switch the entire store between English and Arabic (RTL).',
        },
      ],
    },
    ar: {
      eyebrow: 'مركز المساعدة',
      title: 'الأسئلة الشائعة',
      intro: 'إجابات سريعة حول الطلبات والتوصيل والمقاسات وتوفر المنتجات في Avero.',
      sections: [
        {
          heading: 'ما هي طرق الدفع المتاحة؟',
          body: 'الدفع عند الاستلام (كاش) متاح لجميع محافظات مصر بعد استلام ومعاينة الطلب.',
        },
        {
          heading: 'متى تتوفر المنتجات غير المتوفرة حالياً؟',
          body: 'افتح صفحة أي منتج غير متوفر وسجّل رقم الواتساب أو الإيميل في خانة "بلّغني عند التوفر" ليصلك إشعار فور عودة المنتج.',
        },
        {
          heading: 'كيف أتابع حالة طلبي؟',
          body: 'من صفحة "تتبع الطلب" في القائمة العلوية باستخدام رقم الطلب ورقم الهاتف المسجل.',
        },
        {
          heading: 'هل يمكن تغيير اللغة بين الإنجليزية والعربية؟',
          body: 'نعم، من زر اللغة أعلى الصفحة يمكنك التبديل الفوري بين الإنجليزية والعربية.',
        },
      ],
    },
  },
};

export default function InfoPage({ pageKey = 'faq' }) {
  const { lang } = useLanguage();
  const page = PAGES[pageKey] || PAGES.faq;
  const Icon = page.icon;
  const content = lang === 'ar' ? page.ar : page.en;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <Link
        to="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cocoa hover:text-terracotta mb-6"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        {lang === 'ar' ? 'العودة للمتجر' : 'Back to Shop'}
      </Link>

      <div className="bg-white rounded-3xl border border-sand p-6 sm:p-10 shadow-xs space-y-6">
        <div className="flex items-start gap-4 pb-5 border-b border-sand">
          <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta mb-1">
              {content.eyebrow}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
              {content.title}
            </h1>
            <p className="text-sm text-cocoa mt-2 leading-relaxed">{content.intro}</p>
          </div>
        </div>

        <div className="space-y-5">
          {content.sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h2 className="font-serif text-lg font-bold text-espresso">{section.heading}</h2>
              <p className="text-sm text-cocoa leading-relaxed">{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
