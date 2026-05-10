import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ETHIOPIAN_DOCTORS } from "@/data/ethiopianDoctors";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function ProviderDetailScreen() {
  const { id, doctorId } = useLocalSearchParams<{ id: string; doctorId: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const [activeTab, setActiveTab] = useState<"about" | "services">("about");
  const topPad = Platform.OS === "web" ? 0 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const resolvedId = id ?? doctorId;
  const doctor = ETHIOPIAN_DOCTORS.find((d) => d.id === resolvedId) ?? ETHIOPIAN_DOCTORS[0];

  const bg = colors.isDark ? colors.background : "#FFFFFF";
  const textPrimary = colors.isDark ? "#FFFFFF" : "#202937";
  const textMuted = colors.isDark ? "#94A3B8" : "#64748B";
  const cardBg = colors.isDark ? "rgba(255,255,255,0.06)" : "#F4F7FB";
  const borderCol = colors.isDark ? "rgba(255,255,255,0.1)" : "#E2E8F0";

  const startVideoCall = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!user) {
      Alert.alert("Sign in required", "Please sign in to start a video consultation.");
      return;
    }
    if (!doctor.available) {
      Alert.alert("Doctor Unavailable", `${doctor.name} is currently not available. Please book an appointment or try later.`);
      return;
    }
    router.push({
      pathname: "/video-consultation",
      params: { doctorId: doctor.id, doctorName: doctor.name, specialty: doctor.specialty },
    });
  };

  const bookAppointment = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!user) {
      Alert.alert("Sign in required", "Please sign in to book an appointment.");
      return;
    }
    router.push({
      pathname: "/booking",
      params: { doctorId: doctor.id, doctorName: doctor.name, specialty: doctor.specialty },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {/* ── Dark navy header ── */}
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color="#fff" />
        </Pressable>

        {/* Avatar + name */}
        <View style={styles.profileSection}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarInitials}>
                {doctor.name.split(" ").slice(1, 3).map((n) => n[0]).join("")}
              </Text>
            </View>
            {doctor.onlineStatus && <View style={styles.onlineDot} />}
          </View>
          <Text style={styles.docName}>{doctor.name}</Text>
          <Text style={styles.docSpec}>{doctor.specialty}</Text>
          <Text style={styles.docHosp}>{doctor.hospital} · {doctor.city}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Feather name="star" size={14} color="#D97706" />
              <Text style={styles.metaVal}>{doctor.rating}</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Feather name="clock" size={14} color="rgba(255,255,255,0.7)" />
              <Text style={styles.metaVal}>{doctor.experience}y exp</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={[styles.availBadge, { backgroundColor: doctor.available ? "#05966930" : "#64748B30" }]}>
              <View style={[styles.availDot, { backgroundColor: doctor.available ? "#059669" : "#64748B" }]} />
              <Text style={[styles.availText, { color: doctor.available ? "#059669" : "#94A3B8" }]}>
                {doctor.available ? "Available Now" : "Unavailable"}
              </Text>
            </View>
          </View>
        </View>

        {/* Tabs: About | Services */}
        <View style={styles.profileTabs}>
          {(["about", "services"] as const).map((tab) => {
            const labels = { about: "About", services: "Services" };
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.profileTab, activeTab === tab && styles.profileTabActive]}
              >
                <Text style={[styles.profileTabText, { color: activeTab === tab ? "#fff" : "rgba(255,255,255,0.5)" }]}>
                  {labels[tab]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Scrollable content ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: bottomPad + 100 }}
      >
        {/* ABOUT */}
        {activeTab === "about" && (
          <>
            <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
              <Text style={[styles.cardTitle, { color: textPrimary }]}>Biography</Text>
              <Text style={[styles.bio, { color: textMuted }]}>{doctor.bio}</Text>
            </View>

            <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
              <Text style={[styles.cardTitle, { color: textPrimary }]}>Details</Text>
              {[
                { icon: "map-pin" as const, label: "Hospital", value: doctor.hospital },
                { icon: "award" as const, label: "License No.", value: doctor.licenseNumber },
                { icon: "dollar-sign" as const, label: "Consultation Fee", value: `${(doctor.price / 100).toLocaleString()} ${doctor.currency}` },
                { icon: "clock" as const, label: "Experience", value: `${doctor.experience} years` },
                { icon: "star" as const, label: "Rating", value: `${doctor.rating} / 5.0 (${doctor.reviewCount} reviews)` },
              ].map((item) => (
                <View key={item.label} style={[styles.detailRow, { borderBottomColor: borderCol }]}>
                  <View style={[styles.detailIcon, { backgroundColor: "#315d93" + "18" }]}>
                    <Feather name={item.icon} size={14} color="#315d93" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.detailLabel, { color: textMuted }]}>{item.label}</Text>
                    <Text style={[styles.detailValue, { color: textPrimary }]}>{item.value}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={[styles.disclaimerCard, { backgroundColor: colors.isDark ? "rgba(255,255,255,0.04)" : "#FFF7ED", borderColor: "#FED7AA" }]}>
              <Feather name="shield" size={16} color="#D97706" />
              <Text style={[styles.disclaimerText, { color: textMuted }]}>
                Once communication is established between you and this provider, PULSE Health-Tech Solution holds no responsibility for the further communication or outcome of that interaction.
              </Text>
            </View>
          </>
        )}

        {/* SERVICES */}
        {activeTab === "services" && (
          <>
            <Text style={[styles.cardTitle, { color: textPrimary }]}>Available Consultation Types</Text>

            {doctor.consultationTypes.includes("video") && (
              <Pressable
                onPress={startVideoCall}
                style={({ pressed }) => [styles.serviceRow, { backgroundColor: "#202937", borderColor: "#315d93", opacity: pressed ? 0.9 : 1 }]}
              >
                <View style={[styles.serviceIcon, { backgroundColor: "#315d93" + "40" }]}>
                  <Feather name="video" size={22} color="#7FA8D8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceTitle, { color: "#fff" }]}>Video Consultation</Text>
                  <Text style={[styles.serviceDesc, { color: "rgba(255,255,255,0.55)" }]}>Secure in-app video call · No external apps</Text>
                  <Text style={[{ color: "#7FA8D8", fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 3 }]}>
                    ETB {(doctor.price / 100).toLocaleString()} · {doctor.available ? "Available Now" : "Book ahead"}
                  </Text>
                </View>
                <View style={[styles.liveTag, { backgroundColor: doctor.available ? "#059669" : "#64748B" }]}>
                  <Text style={styles.liveTagText}>{doctor.available ? "LIVE" : "BOOK"}</Text>
                </View>
              </Pressable>
            )}

            {doctor.consultationTypes.includes("phone") && (
              <Pressable
                onPress={bookAppointment}
                style={({ pressed }) => [styles.serviceRow, { backgroundColor: cardBg, borderColor: borderCol, opacity: pressed ? 0.9 : 1 }]}
              >
                <View style={[styles.serviceIcon, { backgroundColor: "#059669" + "18" }]}>
                  <Feather name="phone" size={22} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceTitle, { color: textPrimary }]}>Phone / Audio Consultation</Text>
                  <Text style={[styles.serviceDesc, { color: textMuted }]}>Voice consultation over phone call</Text>
                </View>
                <View style={[styles.availBadge, { backgroundColor: "#05966920" }]}>
                  <Text style={[styles.availText, { color: "#059669" }]}>Available</Text>
                </View>
              </Pressable>
            )}

            {doctor.consultationTypes.includes("homecare") && (
              <Pressable
                onPress={bookAppointment}
                style={({ pressed }) => [styles.serviceRow, { backgroundColor: cardBg, borderColor: borderCol, opacity: pressed ? 0.9 : 1 }]}
              >
                <View style={[styles.serviceIcon, { backgroundColor: "#D97706" + "18" }]}>
                  <Feather name="home" size={22} color="#D97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceTitle, { color: textPrimary }]}>Home Care Visit</Text>
                  <Text style={[styles.serviceDesc, { color: textMuted }]}>Doctor visits you at home</Text>
                </View>
                <View style={[styles.availBadge, { backgroundColor: "#05966920" }]}>
                  <Text style={[styles.availText, { color: "#059669" }]}>Available</Text>
                </View>
              </Pressable>
            )}

            {/* Online status */}
            <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
              <Text style={[styles.cardTitle, { color: textPrimary }]}>Current Status</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={[styles.statusCircle, { backgroundColor: doctor.onlineStatus ? "#059669" : "#64748B" }]} />
                <Text style={[{ fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 }, { color: textPrimary }]}>
                  {doctor.onlineStatus ? "Online — Ready for consultations" : "Currently offline"}
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* ── Persistent bottom action bar ── */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 10, backgroundColor: bg, borderTopColor: borderCol }]}>
        <Pressable
          onPress={bookAppointment}
          style={({ pressed }) => [styles.bookBtn, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Feather name="calendar" size={16} color="#fff" />
          <Text style={styles.bookBtnText}>Book · ETB {(doctor.price / 100).toLocaleString()}</Text>
        </Pressable>

        {doctor.consultationTypes.includes("video") && (
          <Pressable
            onPress={startVideoCall}
            style={({ pressed }) => [styles.videoBtn, { opacity: pressed ? 0.9 : 1, borderColor: "#315d93" }]}
          >
            <Feather name="video" size={16} color="#315d93" />
            <Text style={styles.videoBtnText}>Video Call</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { backgroundColor: "#202937", paddingHorizontal: 20, paddingBottom: 0 },
  backBtn: { marginBottom: 16 },
  profileSection: { alignItems: "center", gap: 6, marginBottom: 16 },
  avatarWrap: { position: "relative" },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: "rgba(49,93,147,0.5)", alignItems: "center", justifyContent: "center" },
  avatarInitials: { color: "#fff", fontSize: 30, fontFamily: "Inter_700Bold" },
  onlineDot: { position: "absolute", bottom: 4, right: 4, width: 16, height: 16, borderRadius: 8, backgroundColor: "#059669", borderWidth: 2, borderColor: "#202937" },
  docName: { color: "#fff", fontSize: 22, fontFamily: "Inter_700Bold" },
  docSpec: { color: "#7FA8D8", fontSize: 14, fontFamily: "Inter_500Medium" },
  docHosp: { color: "rgba(255,255,255,0.55)", fontSize: 12, fontFamily: "Inter_400Regular" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaVal: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  metaDivider: { width: 1, height: 14, backgroundColor: "rgba(255,255,255,0.2)" },
  availBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  availDot: { width: 6, height: 6, borderRadius: 3 },
  availText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  profileTabs: { flexDirection: "row", borderTopWidth: 0.5, borderTopColor: "rgba(255,255,255,0.15)", marginTop: 6 },
  profileTab: { flex: 1, paddingVertical: 14, alignItems: "center" },
  profileTabActive: { borderBottomWidth: 3, borderBottomColor: "#315d93" },
  profileTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  card: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 12 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  bio: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 21 },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 10, borderBottomWidth: 0.5 },
  detailIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 2 },
  detailLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  detailValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  disclaimerCard: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  disclaimerText: { flex: 1, fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 17 },
  serviceRow: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 14, borderWidth: 1 },
  serviceIcon: { width: 50, height: 50, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  serviceTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  serviceDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  liveTag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  liveTagText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  statusCircle: { width: 12, height: 12, borderRadius: 6 },
  // Bottom bar
  bottomBar: { flexDirection: "row", gap: 10, paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 0.5 },
  bookBtn: { flex: 1, backgroundColor: "#202937", borderRadius: 14, padding: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  bookBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  videoBtn: { flex: 1, backgroundColor: "transparent", borderRadius: 14, padding: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1.5 },
  videoBtnText: { color: "#315d93", fontSize: 14, fontFamily: "Inter_700Bold" },
});
