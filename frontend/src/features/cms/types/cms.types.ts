export type CmsProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  status: "Published" | "Draft";
};

export type CmsPromotion = {
  id: string;
  name: string;
  placement: string;
  status: "Active" | "Scheduled";
};

export type CmsAsset = {
  id: string;
  name: string;
  type: "Product image" | "Banner";
  status: "Ready" | "Needs review";
};
