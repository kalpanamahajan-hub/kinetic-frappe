import React from "react";
import { YStack, XStack, Card, MText, Button, StateBadge } from "@framework-m/ui";
import { Sparkles } from "@iitb/kinetic-shell";

export const QrPosCard: React.FC = () => {
  return (
    <Card
      backgroundColor="$background"
      borderColor="$borderColor"
      borderWidth={1}
      borderRadius={14}
      padding="$4"
      width="100%"
      gap="$4"
    >
      <XStack alignItems="center" gap="$3">
        <YStack
          width={32}
          height={32}
          borderRadius={8}
          backgroundColor="$backgroundSecondary"
          borderWidth={1}
          borderColor="$borderColor"
          alignItems="center"
          justifyContent="center"
        >
          <Sparkles size={18} color="$primary" />
        </YStack>
        <YStack gap="$1" flex={1}>
          <XStack alignItems="center" gap="$2" flexWrap="wrap">
            <MText fontSize={16} fontWeight="700" color="$color">
              QR &amp; POS Receipt Portal
            </MText>
            <StateBadge state="Active" />
          </XStack>
        </YStack>
      </XStack>
      <YStack gap="$2">
        <Card
          padding="$3"
          backgroundColor="$backgroundSecondary"
          borderWidth={1}
          borderColor="$borderColor"
          borderRadius={10}
          gap="$2"
        >
          <MText fontSize={13} fontWeight="600" color="$color">
            QR & POS Receipts
          </MText>
          <MText fontSize={12} color="$color" opacity={0.7}>
            Generate QR codes and view POS receipts.
          </MText>
          <XStack gap="$2" marginTop="$2">
            <Button
              size="$sm"
              variant="primary"
              backgroundColor="$primary"
              borderRadius={6}
              height={32}
              paddingHorizontal={16}
              onPress={() => {
                if (typeof window !== "undefined") {
                  window.history.pushState(null, "", "/qr-pos");
                  window.dispatchEvent(new PopStateEvent("popstate"));
                }
              }}
            >
              <MText fontSize={12} fontWeight="600" color="$primaryColor">
                Open Portal
              </MText>
            </Button>
          </XStack>
        </Card>
      </YStack>
    </Card>
  );
};
