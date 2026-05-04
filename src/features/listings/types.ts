export type Listing = {
  id: string;
  title: string;
  category: string;
  area: string;
  postedDate: Date;
};

export type ListingFilterOption = {
  label: string;
  value: string | null;
};
