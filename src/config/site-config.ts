export interface GroupMember {
  order: number;
  name: string;
  role: string;
}

export interface SiteConfig {
  brandName: string;
  tagline: string;
  groupInfo: {
    groupName: string;
    course: string;
    lecturer: string;
    email: string;
    phone: string;
    disclaimer: string;
    members: GroupMember[];
  };
  shipping: {
    standardFee: number;
    freeShipThreshold: number;
  };
  limits: {
    maxLineQuantity: number;
    maxOrderItems: number;
    maxOrderAmount: number;
    maxPageSize: number;
    maxUserAddresses?: number;
  };
  payment: {
    paymentMode: string;
    simulatorEnabled: boolean;
    attemptExpiryMinutes: number;
    sandboxBanner: string;
  };
}

export const SITE_CONFIG_FALLBACK: SiteConfig = {
  brandName: "LEMONADE.",
  tagline: "YOUR EVERYDAY BEAUTY — A little glow, a lot of you.",
  groupInfo: {
    groupName: "Nhóm 4",
    course: "Thương mại điện tử",
    lecturer: "TS. Vũ Thị Nữ",
    email: "hathibao2006@gmail.com",
    phone: "0355608016",
    disclaimer:
      "Website được xây dựng phục vụ mục đích học tập và thực hành môn học, không phải website thương mại chính thức của LEMONADE.",
    members: [
      { order: 1, name: "Hà Thị Bảo", role: "Nhóm trưởng" },
      { order: 2, name: "Võ Thị Ngọc Bích", role: "Thành viên" },
      { order: 3, name: "Nguyễn Vũ Hùng", role: "Thành viên" },
      { order: 4, name: "Đào Duy Thùy Hương", role: "Thành viên" },
      { order: 5, name: "Phạm Thị Mỹ Lệ", role: "Thành viên" },
      { order: 6, name: "Lê Thị Bích Ly", role: "Thành viên" },
      { order: 7, name: "Phạm Hải Phong", role: "Thành viên" },
      { order: 8, name: "Trần Đoàn Thục Quyên", role: "Thành viên" },
      { order: 9, name: "La Thanh Thảo", role: "Thành viên" },
      { order: 10, name: "Nguyễn Minh Thư", role: "Thành viên" },
      { order: 11, name: "Võ Thị Ánh Vy", role: "Thành viên" },
    ],
  },
  shipping: {
    standardFee: 30000,
    freeShipThreshold: 500000,
  },
  limits: {
    maxLineQuantity: 20,
    maxOrderItems: 30,
    maxOrderAmount: 100000000,
    maxPageSize: 48,
    maxUserAddresses: 10,
  },
  payment: {
    paymentMode: "SANDBOX",
    simulatorEnabled: true,
    attemptExpiryMinutes: 15,
    sandboxBanner: "[MÔI TRƯỜNG THỬ NGHIỆM - KHÔNG PHẢI GIAO DỊCH THẬT]",
  },
};
