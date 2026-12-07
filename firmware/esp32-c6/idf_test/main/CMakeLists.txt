idf_component_register(
    SRCS
        "app_main.cpp"
        "../../protocol_v1.cpp"
        "../../protocol_v1_test.cpp"
        "../../protocol_v1_inputs_test.cpp"
    INCLUDE_DIRS "../.."
)

target_compile_features(${COMPONENT_LIB} PRIVATE cxx_std_17)
target_compile_options(${COMPONENT_LIB} PRIVATE -Wall -Wextra -Werror -pedantic -UNDEBUG)
