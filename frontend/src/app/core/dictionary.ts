type Entry = { en: string; ar: string };

export const DICTIONARY: Record<string, Entry> = {
  // Navigation
  'nav.home': { en: 'Home', ar: 'الرئيسية' },
  'nav.shop': { en: 'Shop all', ar: 'كل المنتجات' },
  'nav.cart': { en: 'Bag', ar: 'الحقيبة' },
  'nav.menu': { en: 'Menu', ar: 'القائمة' },
  'nav.switchLang': { en: 'العربية', ar: 'English' },
  'nav.admin': { en: 'Store admin', ar: 'إدارة المتجر' },

  // Home
  'home.eyebrow': { en: 'New season · Cairo', ar: 'موسم جديد · القاهرة' },
  'home.title': { en: 'Quiet elegance for every day.', ar: 'أناقة هادئة لكل يوم.' },
  'home.subtitle': {
    en: 'Knitwear, layered looks and gold-tone stainless steel jewelry — chosen with care, ordered in seconds on WhatsApp.',
    ar: 'تريكو، إطلالات بطبقات، وإكسسوارات ستانلس ستيل ذهبية — مختارة بعناية، واطلبيها في ثواني على واتساب.'
  },
  'home.shopNow': { en: 'Shop the collection', ar: 'تسوقي المجموعة' },
  'home.jewelry': { en: 'Discover jewelry', ar: 'اكتشفي الإكسسوارات' },
  'home.categories': { en: 'Shop by category', ar: 'تسوقي حسب القسم' },
  'home.featured': { en: 'Loved right now', ar: 'الأكثر طلبًا الآن' },
  'home.viewAll': { en: 'View all', ar: 'عرض الكل' },
  'home.items': { en: '{n} pieces', ar: '{n} قطعة' },
  'home.howTitle': { en: 'Ordering is simple', ar: 'الطلب سهل جدًا' },
  'home.step1': { en: 'Pick your pieces', ar: 'اختاري قطعك' },
  'home.step1d': { en: 'Choose size and color, add to your bag.', ar: 'اختاري المقاس واللون وأضيفي للحقيبة.' },
  'home.step2': { en: 'Add your details', ar: 'أدخلي بياناتك' },
  'home.step2d': { en: 'Name, phone and delivery address — no account needed.', ar: 'الاسم والموبايل والعنوان — بدون إنشاء حساب.' },
  'home.step3': { en: 'Send on WhatsApp', ar: 'ابعتي على واتساب' },
  'home.step3d': { en: 'Your order message is written for you. Just tap send.', ar: 'رسالة الطلب جاهزة، فقط اضغطي إرسال.' },
  'home.promise1': { en: 'Stainless steel — no tarnish', ar: 'ستانلس ستيل — لا يتغير لونه' },
  'home.promise2': { en: 'Cash on delivery', ar: 'الدفع عند الاستلام' },
  'home.promise3': { en: 'Personal help on WhatsApp', ar: 'مساعدة شخصية على واتساب' },

  // Shop
  'shop.title': { en: 'The collection', ar: 'المجموعة' },
  'shop.all': { en: 'All', ar: 'الكل' },
  'shop.search': { en: 'Search pieces…', ar: 'ابحثي عن منتج…' },
  'shop.sort': { en: 'Sort', ar: 'ترتيب' },
  'shop.sortNewest': { en: 'Featured', ar: 'المميز' },
  'shop.sortLow': { en: 'Price: low to high', ar: 'السعر: من الأقل' },
  'shop.sortHigh': { en: 'Price: high to low', ar: 'السعر: من الأعلى' },
  'shop.empty': { en: 'No pieces match your search.', ar: 'لا توجد منتجات مطابقة.' },
  'shop.count': { en: '{n} pieces', ar: '{n} قطعة' },

  // Product
  'product.sale': { en: 'Sale', ar: 'خصم' },
  'product.soldOut': { en: 'Sold out', ar: 'نفذت الكمية' },
  'product.size': { en: 'Size', ar: 'المقاس' },
  'product.color': { en: 'Color', ar: 'اللون' },
  'product.quantity': { en: 'Quantity', ar: 'الكمية' },
  'product.add': { en: 'Add to bag', ar: 'أضيفي للحقيبة' },
  'product.buyNow': { en: 'Buy now', ar: 'اشتري الآن' },
  'product.added': { en: 'Added to your bag', ar: 'تمت الإضافة للحقيبة' },
  'product.chooseSize': { en: 'Please choose a size', ar: 'من فضلك اختاري المقاس' },
  'product.chooseColor': { en: 'Please choose a color', ar: 'من فضلك اختاري اللون' },
  'product.lowStock': { en: 'Only {n} left', ar: 'متبقي {n} فقط' },
  'product.notFound': { en: 'This piece is no longer available.', ar: 'هذا المنتج غير متاح حاليًا.' },
  'product.back': { en: 'Back to shop', ar: 'العودة للمتجر' },
  'product.askWhatsApp': { en: 'Ask about this piece on WhatsApp', ar: 'اسألي عن المنتج على واتساب' },
  'product.askMessage': { en: 'Hello NOSA STORE, I would like to ask about: {name}', ar: 'أهلاً NOSA STORE، أريد الاستفسار عن: {name}' },
  'product.delivery': { en: 'Cash on delivery · Confirmed with you on WhatsApp', ar: 'الدفع عند الاستلام · يتم التأكيد معك على واتساب' },

  // Cart
  'cart.title': { en: 'Your bag', ar: 'حقيبتك' },
  'cart.empty': { en: 'Your bag is empty.', ar: 'حقيبتك فارغة.' },
  'cart.continue': { en: 'Continue shopping', ar: 'متابعة التسوق' },
  'cart.remove': { en: 'Remove', ar: 'حذف' },
  'cart.subtotal': { en: 'Subtotal', ar: 'المجموع' },
  'cart.delivery': { en: 'Delivery', ar: 'التوصيل' },
  'cart.deliveryConfirm': { en: 'Confirmed on WhatsApp', ar: 'يتم تأكيده على واتساب' },
  'cart.free': { en: 'Free', ar: 'مجاني' },
  'cart.total': { en: 'Total', ar: 'الإجمالي' },
  'cart.checkout': { en: 'Checkout', ar: 'إتمام الطلب' },
  'cart.updated': { en: 'Some items were updated to the latest price or availability.', ar: 'تم تحديث بعض المنتجات حسب آخر سعر أو توفر.' },

  // Checkout
  'checkout.title': { en: 'Delivery details', ar: 'بيانات التوصيل' },
  'checkout.subtitle': {
    en: 'No account needed. After you confirm, WhatsApp opens with your order ready to send to NOSA STORE.',
    ar: 'بدون حساب. بعد التأكيد يفتح واتساب ورسالة طلبك جاهزة للإرسال إلى NOSA STORE.'
  },
  'checkout.name': { en: 'Full name', ar: 'الاسم بالكامل' },
  'checkout.phone': { en: 'Mobile number', ar: 'رقم الموبايل' },
  'checkout.city': { en: 'City / Area', ar: 'المدينة / المنطقة' },
  'checkout.address': { en: 'Full address', ar: 'العنوان بالتفصيل' },
  'checkout.addressHint': { en: 'Street, building, floor, apartment', ar: 'الشارع، العمارة، الدور، الشقة' },
  'checkout.notes': { en: 'Notes (optional)', ar: 'ملاحظات (اختياري)' },
  'checkout.summary': { en: 'Order summary', ar: 'ملخص الطلب' },
  'checkout.submit': { en: 'Confirm & send on WhatsApp', ar: 'تأكيد وإرسال على واتساب' },
  'checkout.sending': { en: 'Placing your order…', ar: 'جاري تسجيل طلبك…' },
  'checkout.required': { en: 'This field is required', ar: 'هذا الحقل مطلوب' },
  'checkout.invalidPhone': { en: 'Enter a valid mobile number', ar: 'أدخلي رقم موبايل صحيح' },
  'checkout.tooShort': { en: 'Please add more detail', ar: 'من فضلك أضيفي تفاصيل أكثر' },
  'checkout.error': { en: 'We could not place your order. Please try again.', ar: 'تعذر تسجيل الطلب. حاولي مرة أخرى.' },
  'checkout.network': { en: 'Connection problem. Check your internet and try again.', ar: 'مشكلة في الاتصال. تأكدي من الإنترنت وحاولي مرة أخرى.' },
  'checkout.tooMany': { en: 'Too many attempts. Please wait a minute and try again.', ar: 'محاولات كثيرة. انتظري دقيقة وحاولي مرة أخرى.' },

  // Success
  'success.title': { en: 'Order received!', ar: 'تم استلام طلبك!' },
  'success.number': { en: 'Order number', ar: 'رقم الطلب' },
  'success.text': {
    en: 'Your order is saved. Tap the button below to send it on WhatsApp so we can confirm delivery with you.',
    ar: 'تم حفظ طلبك. اضغطي على الزر لإرسال الطلب على واتساب لنؤكد معك التوصيل.'
  },
  'success.opening': { en: 'Opening WhatsApp…', ar: 'جاري فتح واتساب…' },
  'success.send': { en: 'Send order on WhatsApp', ar: 'إرسال الطلب على واتساب' },
  'success.copy': { en: 'Copy message', ar: 'نسخ الرسالة' },
  'success.copied': { en: 'Copied!', ar: 'تم النسخ!' },
  'success.manual': { en: 'WhatsApp did not open? Send the copied message to {phone}.', ar: 'لم يفتح واتساب؟ أرسلي الرسالة المنسوخة إلى {phone}.' },
  'success.missing': { en: 'We could not find this order on this device.', ar: 'لم نجد هذا الطلب على هذا الجهاز.' },
  'success.home': { en: 'Back to the store', ar: 'العودة للمتجر' },

  // Footer
  'footer.tagline': { en: 'Clothing, accessories & everyday essentials.', ar: 'ملابس، إكسسوارات، ومنتجات يومية.' },
  'footer.contact': { en: 'Chat with us', ar: 'تواصلي معنا' },
  'footer.rights': { en: 'All rights reserved.', ar: 'جميع الحقوق محفوظة.' },

  // Common
  'common.loading': { en: 'Loading…', ar: 'جاري التحميل…' },
  'common.error': { en: 'Something went wrong. Please refresh the page.', ar: 'حدث خطأ. من فضلك أعيدي تحميل الصفحة.' },
  'common.retry': { en: 'Try again', ar: 'حاولي مرة أخرى' }
};
