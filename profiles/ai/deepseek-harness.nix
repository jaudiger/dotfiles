{
  config,
  inputs,
  lib,
  pkgs,
  ...
}:

let
  host = config.modules.host;

  deepseekHarness = pkgs.callPackage ../../pkgs/deepseek-harness.nix { };

  # Rules
  rulesDir = ../../config/agents/rules;
  ruleFiles = builtins.sort (a: b: a < b) (builtins.attrNames (builtins.readDir rulesDir));
  sharedRulesPrompt = lib.concatMapStringsSep "\n\n" (
    name: builtins.readFile (rulesDir + "/${name}")
  ) ruleFiles;

  # Configurations
  basePatch = builtins.readFile ../../config/deepseek-harness/profiles/shared/base.patch.yml;
  subagentPresetsPatch = builtins.readFile ../../config/deepseek-harness/profiles/shared/subagent-presets.patch.yml;
  webPatch = lib.concatStrings [
    basePatch
    "\n"
    (builtins.readFile ../../config/deepseek-harness/profiles/web/cordis.patch.yml)
    "\n"
    subagentPresetsPatch
  ];
  webPatchSeed = pkgs.writeText "dsh-web-cordis.patch.yml" webPatch;
in
{
  modules.home-manager = {
    home = {
      packages = [ deepseekHarness ];

      file = {
        "dshAgentInstructions" = {
          text = sharedRulesPrompt;
          target = ".dsh/AGENTS.md";
        };

        "dshUpdateDshSkill" = {
          source = ../../config/deepseek-harness/skills/update-dsh;
          target = ".dsh/skills/update-dsh";
        };

        "dshAcpCordisPatch" = {
          source = ../../config/deepseek-harness/profiles/shared/base.patch.yml;
          target = ".dsh/profiles/acp/cordis.patch.yml";
        };

        "dshDefaultCordisPatch" = {
          source = ../../config/deepseek-harness/profiles/default/cordis.patch.yml;
          target = ".dsh/cordis.patch.yml";
        };
      };

      activation.dshWebCordisPatch = inputs.home-manager.lib.hm.dag.entryAfter [ "linkGeneration" ] ''
        target=${lib.escapeShellArg "${host.homeDirectory}/.dsh/profiles/web/cordis.patch.yml"}
        seed=${lib.escapeShellArg (toString webPatchSeed)}
        run mkdir -p "$(dirname "$target")"
        if [ -n "''${DRY_RUN:-}" ]; then
          run cp "$seed" "$target"
          run chmod 600 "$target"
        else
          (
            temp="$(${pkgs.coreutils}/bin/mktemp "$target.hm-seed.XXXXXX")"
            trap 'rm -f "$temp"' EXIT
            run cp "$seed" "$temp"
            run chmod 600 "$temp"
            run mv -f "$temp" "$target"
          )
        fi
      '';

      sessionVariables = {
        DSH_HOME = "${host.homeDirectory}/.dsh";
        DSH_BASH_PATH = "${pkgs.bashInteractive}/bin/bash";
        DSH_TELEMETRY_DISABLED = "1";
      };
    };
  };
}
