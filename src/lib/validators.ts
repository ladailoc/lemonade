import { z } from "zod";
import { isValidVietnamesePhone, normalizeVietnamesePhone } from "./phone";

export const checkoutFormSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Họ và tên phải có ít nhất 2 ký tự")
    .max(100, "Họ và tên tối đa 100 ký tự"),
  customerPhone: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số điện thoại")
    .refine(isValidVietnamesePhone, {
      message: "Số điện thoại Việt Nam không hợp lệ (VD: 0912345678 hoặc +84 912 345 678)",
    })
    .transform(normalizeVietnamesePhone),
  customerEmail: z
    .string()
    .trim()
    .max(160, "Email tối đa 160 ký tự")
    .refine((val) => val === "" || z.string().email().safeParse(val).success, {
      message: "Địa chỉ email không đúng định dạng",
    })
    .optional(),
  province: z
    .string()
    .trim()
    .min(2, "Vui lòng chọn hoặc nhập Tỉnh / Thành phố")
    .max(100, "Tên Tỉnh / Thành phố tối đa 100 ký tự"),
  addressDetail: z
    .string()
    .trim()
    .min(5, "Địa chỉ chi tiết phải có ít nhất 5 ký tự")
    .max(255, "Địa chỉ chi tiết tối đa 255 ký tự"),
  note: z
    .string()
    .trim()
    .max(500, "Ghi chú đơn hàng tối đa 500 ký tự")
    .optional(),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER"], {
    errorMap: () => ({ message: "Vui lòng chọn phương thức thanh toán" }),
  }),
});

export type CheckoutFormValues = z.input<typeof checkoutFormSchema>;

export const trackOrderSchema = z.object({
  orderCode: z
    .string()
    .trim()
    .min(6, "Vui lòng nhập mã đơn hàng hợp lệ (VD: LMN-20261213-XXXXXX)")
    .max(60, "Mã đơn hàng không hợp lệ"),
  phone: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số điện thoại đặt hàng")
    .refine(isValidVietnamesePhone, {
      message: "Số điện thoại không hợp lệ",
    })
    .transform(normalizeVietnamesePhone),
});

export const trackByOrderCodeSchema = z.object({
  orderCode: z
    .string()
    .trim()
    .min(6, "Vui lòng nhập mã đơn hàng hợp lệ (VD: LMN-20261213-XXXXXX)")
    .max(60, "Mã đơn hàng không hợp lệ"),
  phone: z
    .string()
    .trim()
    .refine((val) => val === "" || isValidVietnamesePhone(val), {
      message: "Số điện thoại không hợp lệ",
    })
    .transform((val) => (val === "" ? undefined : normalizeVietnamesePhone(val))),
});

export const trackByPhoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số điện thoại đặt hàng")
    .refine(isValidVietnamesePhone, {
      message: "Số điện thoại không hợp lệ",
    })
    .transform(normalizeVietnamesePhone),
});

export const contactFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Họ và tên phải có ít nhất 2 ký tự")
    .max(100, "Họ và tên tối đa 100 ký tự"),
  contactInfo: z
    .string()
    .trim()
    .min(5, "Vui lòng nhập email hoặc số điện thoại liên hệ (tối thiểu 5 ký tự)")
    .max(160, "Thông tin liên hệ tối đa 160 ký tự"),
  subject: z
    .string()
    .trim()
    .min(2, "Tiêu đề phải có ít nhất 2 ký tự")
    .max(160, "Tiêu đề tối đa 160 ký tự"),
  message: z
    .string()
    .trim()
    .min(10, "Nội dung tin nhắn phải có ít nhất 10 ký tự")
    .max(2000, "Nội dung tin nhắn tối đa 2000 ký tự"),
});

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Vui lòng nhập địa chỉ email")
    .max(160, "Email tối đa 160 ký tự")
    .email("Địa chỉ email không hợp lệ"),
});

export function validatePriceRange(minRaw: string, maxRaw: string): string | null {
  const minVal = minRaw.trim() === "" ? null : Number(minRaw);
  const maxVal = maxRaw.trim() === "" ? null : Number(maxRaw);
  if (minVal !== null && (!Number.isFinite(minVal) || minVal < 0)) {
    return "Giá tối thiểu phải là số không âm";
  }
  if (maxVal !== null && (!Number.isFinite(maxVal) || maxVal < 0)) {
    return "Giá tối đa phải là số không âm";
  }
  if (minVal !== null && maxVal !== null && minVal > maxVal) {
    return "Giá tối thiểu không được lớn hơn giá tối đa";
  }
  return null;
}

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Vui lòng nhập email")
    .max(160, "Email tối đa 160 ký tự")
    .email("Địa chỉ email không đúng định dạng"),
  password: z
    .string()
    .min(1, "Vui lòng nhập mật khẩu")
    .max(100, "Mật khẩu tối đa 100 ký tự"),
});

export const registerFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Họ và tên phải có ít nhất 2 ký tự")
      .max(100, "Họ và tên tối đa 100 ký tự"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Vui lòng nhập email")
      .max(160, "Email tối đa 160 ký tự")
      .email("Địa chỉ email không đúng định dạng"),
    phone: z
      .string()
      .trim()
      .refine((val) => val === "" || isValidVietnamesePhone(val), {
        message: "Số điện thoại Việt Nam không hợp lệ (VD: 0912345678)",
      })
      .transform((val) => (val === "" ? undefined : normalizeVietnamesePhone(val)))
      .optional(),
    password: z
      .string()
      .min(8, "Mật khẩu phải có ít nhất 8 ký tự")
      .max(100, "Mật khẩu tối đa 100 ký tự"),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Xác nhận mật khẩu không khớp",
    path: ["confirmPassword"],
  });

export function sanitizeInternalRedirect(
  rawRedirect: string | null | undefined,
  fallback = "/"
): string {
  if (!rawRedirect) return fallback;
  const trimmed = rawRedirect.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

export const accountProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Họ và tên phải có ít nhất 2 ký tự")
    .max(100, "Họ và tên tối đa 100 ký tự"),
  phone: z
    .string()
    .trim()
    .refine((val) => val === "" || isValidVietnamesePhone(val), {
      message: "Số điện thoại Việt Nam không hợp lệ (VD: 0912345678 hoặc +84 912 345 678)",
    })
    .transform((val) => (val === "" ? null : normalizeVietnamesePhone(val))),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Vui lòng nhập mật khẩu hiện tại")
      .max(100, "Mật khẩu tối đa 100 ký tự"),
    newPassword: z
      .string()
      .min(8, "Mật khẩu mới phải có ít nhất 8 ký tự")
      .max(100, "Mật khẩu mới tối đa 100 ký tự"),
    confirmNewPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Xác nhận mật khẩu mới không khớp",
    path: ["confirmNewPassword"],
  });

export const userAddressSchema = z.object({
  label: z
    .string()
    .trim()
    .max(40, "Nhãn địa chỉ tối đa 40 ký tự")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : "Nhà riêng")),
  recipientName: z
    .string()
    .trim()
    .min(2, "Tên người nhận phải có ít nhất 2 ký tự")
    .max(100, "Tên người nhận tối đa 100 ký tự"),
  recipientPhone: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số điện thoại người nhận")
    .refine(isValidVietnamesePhone, {
      message: "Số điện thoại Việt Nam không hợp lệ (VD: 0912345678)",
    })
    .transform(normalizeVietnamesePhone),
  province: z
    .string()
    .trim()
    .min(2, "Vui lòng chọn hoặc nhập Tỉnh / Thành phố")
    .max(100, "Tên Tỉnh / Thành phố tối đa 100 ký tự"),
  addressDetail: z
    .string()
    .trim()
    .min(5, "Địa chỉ chi tiết phải có ít nhất 5 ký tự")
    .max(255, "Địa chỉ chi tiết tối đa 255 ký tự"),
  isDefault: z.boolean().optional(),
});
