// swift-tools-version: 5.9
// The swift-tools-version declares the minimum version of Swift required to build this package.

import PackageDescription

let package = Package(
    name: "CyberSystems",
    platforms: [
        .iOS(.v17),
        .macOS(.v14)  // Added macOS support for command-line testing during development
    ],
    products: [
        .library(
            name: "CyberSystems",
            targets: ["CyberSystems"]
        ),
        .executable(
            name: "cyber-systems",
            targets: ["CyberSystemsCLI"]
        )
    ],
    targets: [
        .target(
            name: "CyberSystems",
            path: "Sources",
            exclude: [
                "Core/Bots/README.md",
                "Core/Engine/README.md",
                "Core/Models/README.md",
                "Core/Rules/README.md",
                "UI/Components/README.md",
                "UI/Views/README.md"
            ]
        ),
        .executableTarget(
            name: "CyberSystemsCLI",
            dependencies: ["CyberSystems"],
            path: "CLI"
        ),
        .testTarget(
            name: "CyberSystemsTests",
            dependencies: [ "CyberSystems"],
            path: "Tests/CyberSystemsTests"
        ),
        .testTarget(
            name: "CyberSystemsCLITests",
            dependencies: ["CyberSystemsCLI", "CyberSystems"],
            path: "Tests/CyberSystemsCLITests"
        )
    ]
)
