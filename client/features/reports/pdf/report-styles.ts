import { StyleSheet } from "@react-pdf/renderer";

/** The theme's colors from globals.css, which react-pdf can't read */
export const COLORS = {
  primary: "#008258",
  accent: "#d6efe3",
  muted: "#edf6f2",
  border: "#d8e0dd",
  text: "#101e1b",
  mutedText: "#576764",
};

export const FONTS = { latin: "Manrope", urdu: "Noto Naskh Arabic" };

const PAGE_MARGIN = 36;

// Don't use lineHeight: react-pdf applies it again on every page, so the text of
// a long report grows until making the PDF fails
export const styles = StyleSheet.create({
  page: {
    paddingTop: 100,
    paddingBottom: 52,
    paddingHorizontal: PAGE_MARGIN,
    // The second font is used for letters the first one doesn't have
    fontFamily: [FONTS.latin, FONTS.urdu],
    fontSize: 9,
    color: COLORS.text,
  },

  letterhead: {
    position: "absolute",
    top: 28,
    left: PAGE_MARGIN,
    right: PAGE_MARGIN,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.primary,
  },
  letterheadText: { flex: 1, marginLeft: 10 },
  organization: {
    fontSize: 19,
    fontWeight: 700,
    color: COLORS.primary,
  },
  letterheadRight: { alignItems: "flex-end" },

  footer: {
    position: "absolute",
    bottom: 24,
    left: PAGE_MARGIN,
    right: PAGE_MARGIN,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
    fontSize: 7.5,
    color: COLORS.mutedText,
  },

  title: { fontSize: 15, fontWeight: 700 },
  muted: { color: COLORS.mutedText },
  small: { fontSize: 7.5, color: COLORS.mutedText },
  bold: { fontWeight: 700 },
  note: {
    marginTop: 10,
    padding: 8,
    borderRadius: 4,
    backgroundColor: COLORS.muted,
  },

  sectionTitle: {
    marginTop: 18,
    marginBottom: 6,
    fontSize: 11,
    fontWeight: 700,
  },

  cards: {
    marginTop: 14,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: 12,
  },
  card: {
    borderWidth: 0.75,
    borderColor: COLORS.border,
    borderRadius: 6,
  },
  cardTitle: { paddingHorizontal: 10, paddingVertical: 7, fontWeight: 700 },
  cardRow: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  cardTotal: {
    paddingVertical: 7,
    backgroundColor: COLORS.accent,
    borderTopWidth: 0,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    fontSize: 10.5,
    fontWeight: 700,
  },
  right: { textAlign: "right" },
  cardAmount: { alignItems: "flex-end" },

  tableHeader: {
    flexDirection: "row",
    backgroundColor: COLORS.muted,
    fontWeight: 700,
    color: COLORS.mutedText,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  cell: { paddingHorizontal: 4, paddingVertical: 4 },
});
