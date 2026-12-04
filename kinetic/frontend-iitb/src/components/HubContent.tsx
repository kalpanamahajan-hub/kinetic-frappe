import React from "react";
import { PluginRegistry } from "@framework-m/plugin-sdk";
import { YStack } from "@framework-m/ui";
import { KineticSlot } from "@iitb/kinetic-shell";
import {
  ScheduleWidget,
  NoticesWidget,
  ActionRequiredWidget,
} from "@iitb/kinetic-shell";

export const HubContent: React.FC<{
  registry?: PluginRegistry;
  roles?: string[];
  onLaunchPortal?: (portal: { appId: string; label: string; resourceName?: string }) => void;
}> = () => {
  return (
    <YStack width="100%" gap="$4" className="hub-today-grid">
      <KineticSlot name="today" />
      <ScheduleWidget />
      <NoticesWidget />
      <ActionRequiredWidget />
      <KineticSlot name="today-end" />
    </YStack>
  );
};

export default HubContent;
