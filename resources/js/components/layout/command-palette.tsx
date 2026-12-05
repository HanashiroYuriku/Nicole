import { useMemo } from "react";
import { router, usePage } from "@inertiajs/react";
import { LogOutIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { route } from "ziggy-js";

import { useCommandPalette } from "@/components/layout/command-palette-store";
import { logout } from "@/components/layout/nav-user";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { filterNavigation, navigation } from "@/config/navigation";
import { useKeyboardShortcut } from "@/hooks/use-keyboard-shortcut";
import { useTheme } from "@/hooks/use-theme";

/** Global Cmd/Ctrl+K palette: jump to any page the user can open, switch theme, sign out. */
export function CommandPalette() {
  const user = usePage().props.auth.user;
  const { setTheme } = useTheme();
  const { open, setOpen, toggle } = useCommandPalette();

  useKeyboardShortcut({ key: "k", mod: true }, toggle);

  const groups = useMemo(() => filterNavigation(navigation, user), [user]);

  /** Closes the palette before running the action, so focus returns to the page. */
  function run(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Palet perintah"
      description="Cari halaman atau aksi"
    >
      {/* The radix-nova CommandDialog is only the dialog frame; <Command> holds the cmdk state. */}
      <Command>
        <CommandInput placeholder="Cari halaman dan aksi…" />
        <CommandList>
          <CommandEmpty>Tidak ada hasil.</CommandEmpty>

          {groups.map((group) => (
            <CommandGroup key={group.title} heading={group.title}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.routeName}
                  value={`${item.title} ${item.description ?? ""}`}
                  keywords={item.keywords ? [...item.keywords] : undefined}
                  onSelect={() => run(() => router.visit(route(item.routeName)))}
                >
                  <item.icon />
                  <span>{item.title}</span>
                  {item.description ? (
                    <span className="ml-auto truncate text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}

          <CommandSeparator />
          <CommandGroup heading="Tema">
            <CommandItem value="tema theme terang light" onSelect={() => run(() => setTheme("light"))}>
              <SunIcon />
              Terang
            </CommandItem>
            <CommandItem value="tema theme gelap dark" onSelect={() => run(() => setTheme("dark"))}>
              <MoonIcon />
              Gelap
            </CommandItem>
            <CommandItem value="tema theme sistem system" onSelect={() => run(() => setTheme("system"))}>
              <MonitorIcon />
              Sistem
            </CommandItem>
          </CommandGroup>

          {user ? (
            <>
              <CommandSeparator />
              <CommandGroup heading="Akun">
                <CommandItem value="keluar logout sign out" onSelect={() => run(logout)}>
                  <LogOutIcon />
                  Keluar
                </CommandItem>
              </CommandGroup>
            </>
          ) : null}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
