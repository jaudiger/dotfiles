{
  config,
  pkgs,
  lib,
  ...
}:

let
  isDarwin = config.nixpkgs.hostPlatform.isDarwin;
  isLinux = config.nixpkgs.hostPlatform.isLinux;
in
{
  homebrew = lib.mkIf isDarwin {
    casks = [ "tor-browser" ];
  };

  modules.home-manager.home.packages =
    with pkgs;
    [
      arti
    ]
    ++ lib.optionals isLinux [
      tor-browser
    ];
}
