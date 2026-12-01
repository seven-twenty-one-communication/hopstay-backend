"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatPaiseToInr } from "@/lib/location-api";
import { BookingDto, stayBookingApi } from "@/lib/booking-api";

export default function CheckoutPage() {
  const params = useParams<{ bookingId: string }>();
  const router = useRouter();
  const bookingId = params?.bookingId ?? "";

  const [booking, setBooking] = useState<BookingDto | null>(null);
  const [paying, setPaying] = useState(false);
  const [digiLockerStatus, setDigiLockerStatus] = useState<
    "NOT_STARTED" | "VERIFYING" | "VERIFIED"
  >("NOT_STARTED");
  const [maskedId, setMaskedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!bookingId) return;
    void stayBookingApi.getBooking(bookingId).then((data) => {
      if (active) setBooking(data);
    });
    return () => {
      active = false;
    };
  }, [bookingId]);

  async function handleConfirmPayment() {
    if (!booking) return;
    setPaying(true);
    setError(null);
    try {
      const confirmed = await stayBookingApi.confirmPayment(booking.id);
      if (!confirmed || confirmed.status !== "CONFIRMED") {
        setError("Payment was not confirmed by backend. Please retry.");
        return;
      }
      router.push("/trips");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment confirmation failed.");
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader activePillar="stays" />

      <main className="mx-auto max-w-[960px] px-5 py-8 md:px-8">
        {!booking ? (
          <Card className="p-8 text-sm text-[#5B6A74]">
            Loading booking checkout...{" "}
            <Link href="/search" className="font-bold text-[#F36B45] underline">
              Back to search
            </Link>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-5">
              <Card dark className="p-6">
                <Badge tone="terracotta">10-Minute Date Hold Active</Badge>
                <h1 className="mt-3 text-2xl font-bold text-white">
                  Confirm and Pay
                </h1>
                <p className="mt-1 text-xs text-[#E5E9E8]">
                  Reference: {booking.bookingRef} · Status: {booking.status}
                </p>
              </Card>

              <Card className="p-6">
                <h2 className="text-base font-bold text-[#172B3A]">Your Trip</h2>
                <p className="mt-2 text-sm font-semibold text-[#172B3A]">
                  {booking.propertyTitle}
                </p>
                <p className="text-xs text-[#5B6A74]">{booking.locationLabel}</p>
                <p className="mt-3 text-xs font-medium text-[#2C4558]">
                  {booking.checkInDate} → {booking.checkOutDate} ({booking.nights}{" "}
                  nights · {booking.guestsCount} guests)
                </p>

                {/* DigiLocker Verification Gate at Booking Time */}
                <div className="mt-5 rounded-[16px] border border-[#D7DDD9] bg-[#F7F4EF] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#172B3A]">
                        DigiLocker Guest ID Verification
                      </p>
                      <p className="text-[11px] text-[#5B6A74]">
                        Required only at booking/check-in · Masked Aadhaar (`XXXXXXXX4321`)
                      </p>
                    </div>
                    {digiLockerStatus === "VERIFIED" ? (
                      <Badge tone="success">VERIFIED ({maskedId})</Badge>
                    ) : (
                      <Button
                        type="button"
                        variant="ink"
                        onClick={() => {
                          setDigiLockerStatus("VERIFYING");
                          setTimeout(() => {
                            setDigiLockerStatus("VERIFIED");
                            setMaskedId("XXXXXXXX4321");
                          }, 500);
                        }}
                        className="text-xs"
                      >
                        {digiLockerStatus === "VERIFYING"
                          ? "Connecting..."
                          : "Verify via DigiLocker"}
                      </Button>
                    )}
                  </div>
                </div>

                {error && (
                  <p className="mt-4 rounded-[12px] bg-[#B83A3A]/10 p-3 text-xs font-semibold text-[#B83A3A]">
                    {error}
                  </p>
                )}

                <Button
                  onClick={() => void handleConfirmPayment()}
                  disabled={
                    paying ||
                    booking.status === "CONFIRMED" ||
                    digiLockerStatus !== "VERIFIED"
                  }
                  className="mt-6 w-full py-3"
                >
                  {paying
                    ? "Verifying with payment backend..."
                    : digiLockerStatus !== "VERIFIED"
                    ? "Complete DigiLocker Verification to Pay"
                    : `Pay ${formatPaiseToInr(booking.totalAmountPaise)} & Confirm`}
                </Button>
              </Card>
            </div>

            <Card className="h-fit rounded-[24px] p-6">
              <h2 className="text-base font-bold text-[#172B3A]">
                Price Breakdown (INR)
              </h2>
              <div className="mt-4 space-y-2.5 text-xs text-[#2C4558]">
                <div className="flex justify-between">
                  <span>Accommodation ({booking.nights} nights)</span>
                  <span className="tabular-nums">
                    {formatPaiseToInr(booking.baseAmountPaise)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Cleaning fee</span>
                  <span className="tabular-nums">
                    {formatPaiseToInr(booking.cleaningFeePaise)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Platform service fee</span>
                  <span className="tabular-nums">
                    {formatPaiseToInr(booking.serviceFeePaise)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GST (Section 9(5))</span>
                  <span className="tabular-nums">
                    {formatPaiseToInr(booking.gstPaise)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E9E8] pt-3 text-sm font-bold text-[#172B3A]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">
                    {formatPaiseToInr(booking.totalAmountPaise)}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
